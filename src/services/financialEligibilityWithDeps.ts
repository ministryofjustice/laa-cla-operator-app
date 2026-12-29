import { randomUUID } from "node:crypto";
import type { EffectFunctionContext } from "@ministryofjustice/hmpps-forge/core";
import type {
  Deps,
  FinancialEligibilityEffectsWithDeps,
} from "#packages/cfe-eligibility-journey/src/api.js";
import { clearControlledWorkAnswers } from "#packages/cfe-eligibility-journey/src/controlledWork/controlledWorkSession.js";
import { CLIENT_DATE_OF_BIRTH_DATA_KEY } from "#packages/cfe-eligibility-journey/src/index.js";
import { CONTROLLED_WORK_DATA_KEYS } from "#packages/cfe-eligibility-journey/src/controlledWork/controlledWorkEffects.js";
import {
  deriveControlledWorkContext,
  findMissingSteps,
  isControlledWorkComplete,
} from "#packages/cfe-eligibility-journey/src/controlledWork/controlledWorkSteps.js";
import { readControlledWorkAnswers } from "#packages/cfe-eligibility-journey/src/controlledWork/controlledWorkSession.js";
import {
  clearEligibilitySubmissionError,
  controlledWorkFingerprint,
  invalidatePreparedEligibilitySnapshot,
} from "#packages/cfe-eligibility-journey/src/draftState.js";
import type { FinancialEligibilitySession } from "#packages/cfe-eligibility-journey/src/context.type.js";
import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import type { loadAdaptationDetails } from "#src/services/api/adaptationDetailsService.js";
import type { loadCase } from "#src/services/api/caseDetailsService.js";
import type { loadPersonalDetails } from "#src/services/api/personalDetailsService.js";
import type { getBenefitTypeSuggestions } from "#src/services/cfeBenefitTypesClient.js";
import { CfeClient, CfeClientError } from "#src/services/cfeClient.js";
import { buildControlledWorkCfeAssessmentFromSession } from "#src/services/cfeControlledWorkPayload.js";
import { ControlledWorkCfePayloadError } from "#src/services/cfeControlledWorkPayloadTypes.js";
import {
  getBreakdown,
  getRemarks,
  getSummaryTotals,
} from "#src/services/cfeResultDisplay.js";

interface HostApiService {
  loadCase: typeof loadCase;
  loadPersonalDetails?: typeof loadPersonalDetails;
  loadAdaptationDetails?: typeof loadAdaptationDetails;
  getBenefitTypeSuggestions: typeof getBenefitTypeSuggestions;
}

/**
 * Maps known assessment failures to safe operator-facing messages.
 * @param {unknown} error Assessment failure.
 * @returns {string} Safe message for a known failure.
 */
function assessmentErrorMessage(error: unknown): string {
  if (error instanceof ControlledWorkCfePayloadError) {
    return "The assessment could not be prepared. Check the answers and client date of birth.";
  }
  if (error instanceof CfeClientError) {
    const messages = {
      configuration:
        "The assessment service is not configured. Contact support.",
      timeout: "The assessment service timed out. No result was returned.",
      network:
        "The assessment service could not be reached. No result was returned.",
      http: "The assessment service could not complete the request. No result was returned.",
      "invalid-response":
        "The assessment service returned an invalid response. No result was shown.",
    };
    return messages[error.code];
  }
  if (error instanceof Error) throw error;
  throw new Error("Unexpected assessment failure", { cause: error });
}

/**
 * Gets the case identifier from the current journey route.
 * @param {EffectFunctionContext} context The Forge effect context
 * @returns {string} The case identifier
 */
function getCaseId(context: EffectFunctionContext): string {
  const caseId = context.getRequestParam("caseId");
  if (!caseId) {
    throw new Error(
      "No caseId found in the financial eligibility journey path",
    );
  }
  return caseId;
}

/**
 * Gets the session used to hold case-scoped eligibility drafts.
 * @param {EffectFunctionContext} context The Forge effect context
 * @returns {FinancialEligibilitySession} The current session
 */
function getSession(
  context: EffectFunctionContext,
): FinancialEligibilitySession {
  const session = context.getSession() as
    FinancialEligibilitySession | undefined;
  if (!session) {
    throw new Error(
      "No session is available for the financial eligibility journey",
    );
  }
  return session;
}

/**
 * Stores the missing-answer result for redirects and inline validation messages.
 * @param {EffectFunctionContext} context The Forge effect context
 * @param {FinancialEligibilitySession} session The current session
 * @param {string} caseId The case identifier
 * @param {{answerCode: string, stepPath: string} | undefined} missing The first missing answer
 * @returns {void}
 */
function setValidationResult(
  context: EffectFunctionContext,
  session: FinancialEligibilitySession,
  caseId: string,
  missing: { answerCode: string; stepPath: string } | undefined,
): void {
  if (missing) {
    session.eligibilitySubmissionErrors ??= {};
    session.eligibilitySubmissionErrors[caseId] = missing.stepPath;
    context.setData("submissionMissingStep", missing.stepPath);
    context.setData("submissionValidationStep", missing.stepPath);
    return;
  }
  clearEligibilitySubmissionError(session, caseId);
  context.setData("submissionMissingStep", "");
  context.setData("submissionValidationStep", "");
}

/**
 * Validates controlled-work answers with the shared route definitions.
 * @param {EffectFunctionContext} context The Forge page context
 * @param {FinancialEligibilitySession} session The session containing the case draft
 * @param {string} caseId The current case identifier
 * @returns {{answerCode: string, stepPath: string} | undefined} The first missing question, if any
 */
function controlledWorkMissingAnswer(
  context: EffectFunctionContext,
  session: FinancialEligibilitySession,
  caseId: string,
): { answerCode: string; stepPath: string } | undefined {
  const answers = readControlledWorkAnswers(session, caseId);
  const journeyContext = {
    ...deriveControlledWorkContext(
      context.getData(CLIENT_DATE_OF_BIRTH_DATA_KEY),
      new Date(),
    ),
    eligibleForChildcareCosts:
      context.getData(CONTROLLED_WORK_DATA_KEYS.childcareEligible) === true,
  };
  const missing = findMissingSteps(answers, journeyContext)[0];
  if (missing) {
    return {
      answerCode: missing.answerCodes[0] ?? missing.stepCode,
      stepPath: missing.stepCode,
    };
  }
  if (!isControlledWorkComplete(answers, journeyContext)) {
    return {
      answerCode: "controlled-work-incomplete",
      stepPath: "controlled-work-incomplete",
    };
  }
  return undefined;
}

/**
 * Implements session-only eligibility draft and preparation effects.
 */
export class FinancialEligibilityEffectsWithDepsImpl implements FinancialEligibilityEffectsWithDeps {
  private readonly apiService: HostApiService;

  /**
   * Creates the session-only eligibility effect implementation.
   * @param {HostApiService} apiService Host API services used by the journey
   * @param {() => CfeClient} createCfeClient CFE client factory
   */
  constructor(
    apiService: HostApiService,
    private readonly createCfeClient: () => CfeClient = () => new CfeClient(),
  ) {
    this.apiService = apiService;
  }

  /**
   * Loads current case details required by the eligibility journey.
   * @param {Deps} _deps Forge effect dependencies
   * @param {EffectFunctionContext} context The Forge effect context
   * @returns {Promise<void>}
   */
  LoadCaseDetails = async (
    _deps: Deps,
    context: EffectFunctionContext,
  ): Promise<void> => {
    const caseId = getCaseId(context);
    const axiosMiddleware = context.getState("authenticatedAxios");
    if (!axiosMiddleware || typeof axiosMiddleware !== "object") {
      throw new Error(
        "Authenticated API middleware is not available for loading case details",
      );
    }

    const axios = axiosMiddleware as AxiosInstanceWrapper;
    const caseDetails = await this.apiService.loadCase(axios, caseId);
    const personalDetailsPromise = (async () => {
      if (!caseDetails.personal_details) return undefined;
      const loadDetails = this.apiService.loadPersonalDetails;
      if (!loadDetails) {
        throw new Error(
          "Personal details API is unavailable for loading case presentation data",
        );
      }
      return await loadDetails.call(this.apiService, axios, caseId);
    })();
    const adaptationDetailsPromise = (async () => {
      if (!caseDetails.adaptation_details) return undefined;
      const loadDetails = this.apiService.loadAdaptationDetails;
      if (!loadDetails) {
        throw new Error(
          "Adaptation details API is unavailable for loading case presentation data",
        );
      }
      return await loadDetails.call(this.apiService, axios, caseId);
    })();
    const [personalDetails, adaptationDetails] = await Promise.all([
      personalDetailsPromise,
      adaptationDetailsPromise,
    ]);
    const session = getSession(context);
    const savedAssessment = session.controlledWorkAssessments?.[caseId];
    if (
      savedAssessment !== undefined &&
      savedAssessment.clientDateOfBirth !== caseDetails.date_of_birth
    ) {
      delete session.controlledWorkAssessments?.[caseId];
    }
    context.setData("case", {
      ...caseDetails,
      // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- Empty names should fall back to the case record's available value.
      full_name: personalDetails?.full_name || caseDetails.full_name,
    });
    context.setData("caseDetails", { status: "success", data: caseDetails });
    if (personalDetails !== undefined) {
      context.setData("personalDetails", personalDetails);
    }
    if (adaptationDetails !== undefined) {
      context.setData("adaptationDetails", adaptationDetails);
    }
    context.setData(
      CLIENT_DATE_OF_BIRTH_DATA_KEY,
      caseDetails.date_of_birth ?? null,
    );
  };

  /**
   * Loads CFE benefit names for the controlled-work type-ahead field.
   * @param {Deps} _deps Forge effect dependencies
   * @param {EffectFunctionContext} context The Forge effect context
   * @returns {Promise<void>}
   */
  LoadBenefitSuggestions = async (
    _deps: Deps,
    context: EffectFunctionContext,
  ): Promise<void> => {
    const suggestions = await this.apiService.getBenefitTypeSuggestions();
    context.setData(CONTROLLED_WORK_DATA_KEYS.benefitSuggestions, suggestions);
  };

  /**
   * Ensures the case's session-only draft exists. Controlled-work answers are restored, and answers from other
   * cases cleared, by ControlledWorkEffects.RestoreControlledWorkAnswers.
   * @param {Deps} _deps Forge effect dependencies
   * @param {EffectFunctionContext} context The Forge effect context
   * @returns {Promise<void>}
   */
  RestoreCaseDraft = async (
    _deps: Deps,
    context: EffectFunctionContext,
  ): Promise<void> => {
    const caseId = getCaseId(context);
    const session = getSession(context);
    session.financialEligibilityDrafts ??= {};
    session.financialEligibilityDrafts[caseId] ??= {};
  };

  /**
   * Validates the active draft before the review or preparation page is shown.
   * @param {Deps} _deps Forge effect dependencies
   * @param {EffectFunctionContext} context The Forge effect context
   * @returns {Promise<void>}
   */
  ValidateDraftAnswers = async (
    _deps: Deps,
    context: EffectFunctionContext,
  ): Promise<void> => {
    const caseId = getCaseId(context);
    const session = getSession(context);
    setValidationResult(
      context,
      session,
      caseId,
      controlledWorkMissingAnswer(context, session, caseId),
    );
  };

  /**
   * Prepares a session-only controlled-work assessment after validating all active answers.
   * @param {Deps} _deps Forge effect dependencies
   * @param {EffectFunctionContext} context The Forge effect context
   * @returns {Promise<void>}
   */
  PrepareSubmission = async (
    _deps: Deps,
    context: EffectFunctionContext,
  ): Promise<void> => {
    const caseId = getCaseId(context);
    const session = getSession(context);
    const controlledWorkMissing = controlledWorkMissingAnswer(
      context,
      session,
      caseId,
    );
    setValidationResult(context, session, caseId, controlledWorkMissing);
    if (controlledWorkMissing) {
      invalidatePreparedEligibilitySnapshot(session, caseId);
      if (session.controlledWorkAssessments) {
        delete session.controlledWorkAssessments[caseId];
      }
      return;
    }

    const dateOfBirth = context.getData(CLIENT_DATE_OF_BIRTH_DATA_KEY);
    const current = session.controlledWorkAssessments?.[caseId];
    const fingerprint = controlledWorkFingerprint(session, caseId);
    if (
      current !== undefined &&
      current.clientDateOfBirth === dateOfBirth &&
      current.fingerprint === fingerprint
    ) {
      if (session.controlledWorkSubmissionErrors) {
        delete session.controlledWorkSubmissionErrors[caseId];
      }
      context.setData("cfeSubmissionFailed", false);
      return;
    }
    if (session.controlledWorkAssessments) {
      delete session.controlledWorkAssessments[caseId];
    }
    if (session.controlledWorkSubmissionErrors) {
      delete session.controlledWorkSubmissionErrors[caseId];
    }
    try {
      const request = buildControlledWorkCfeAssessmentFromSession(
        session,
        caseId,
        dateOfBirth,
        new Date(),
      );
      const response = await this.createCfeClient().submitAssessment(request);
      session.controlledWorkAssessments ??= {};
      session.controlledWorkAssessments[caseId] = {
        assessmentId: randomUUID(),
        clientDateOfBirth: request.applicant.date_of_birth,
        fingerprint,
        submissionDate: request.assessment.submission_date,
        request,
        response,
      };
      context.setData("cfeSubmissionFailed", false);
    } catch (error) {
      session.controlledWorkSubmissionErrors ??= {};
      session.controlledWorkSubmissionErrors[caseId] =
        assessmentErrorMessage(error);
      context.setData("cfeSubmissionFailed", true);
    }
  };

  /**
   * Checks that the current case still has a valid prepared assessment.
   * @param {Deps} _deps Forge effect dependencies
   * @param {EffectFunctionContext} context The Forge effect context
   * @returns {Promise<void>}
   */
  CheckPreparedSubmission = async (
    _deps: Deps,
    context: EffectFunctionContext,
  ): Promise<void> => {
    const caseId = getCaseId(context);
    const session = getSession(context);
    const prepared = session.controlledWorkAssessments?.[caseId];
    const dateOfBirth = context.getData(CLIENT_DATE_OF_BIRTH_DATA_KEY);
    const hasCurrentDob =
      typeof dateOfBirth === "string"
        ? prepared?.clientDateOfBirth === dateOfBirth
        : prepared?.clientDateOfBirth === undefined;
    const answers = readControlledWorkAnswers(session, caseId);
    const journeyContext = {
      ...deriveControlledWorkContext(dateOfBirth, new Date()),
      eligibleForChildcareCosts:
        context.getData(CONTROLLED_WORK_DATA_KEYS.childcareEligible) === true,
    };
    const exists =
      prepared !== undefined &&
      hasCurrentDob &&
      prepared.fingerprint === controlledWorkFingerprint(session, caseId) &&
      isControlledWorkComplete(answers, journeyContext);
    if (!exists && session.controlledWorkAssessments) {
      delete session.controlledWorkAssessments[caseId];
    }
    if (exists && prepared !== undefined) {
      const overallResult =
        prepared.response.result_summary.overall_result.result.replaceAll(
          "_",
          " ",
        );
      context.setData(
        "cfeOverallResult",
        `${overallResult[0].toUpperCase()}${overallResult.slice(1)}`,
      );
      context.setData("cfeSummaryTotals", getSummaryTotals(prepared.response));
      context.setData("cfeBreakdown", getBreakdown(prepared.response));
      context.setData("cfeRemarks", getRemarks(prepared.response));
      context.setData(
        "cfeInspectionEnabled",
        process.env.NODE_ENV !== "production",
      );
      if (process.env.NODE_ENV !== "production") {
        context.setData(
          "cfeRequestJson",
          JSON.stringify(prepared.request, null, 2),
        );
        context.setData(
          "cfeResponseJson",
          JSON.stringify(prepared.response, null, 2),
        );
      }
    }
    context.setData("preparedSubmissionExists", exists);
  };

  /**
   * Restores the session validation message on the active missing-answer page.
   * @param {Deps} _deps Forge effect dependencies
   * @param {EffectFunctionContext} context The Forge effect context
   * @returns {Promise<void>}
   */
  RestoreSubmissionError = async (
    _deps: Deps,
    context: EffectFunctionContext,
  ): Promise<void> => {
    const caseId = getCaseId(context);
    const session = getSession(context);
    const errorStep = session.eligibilitySubmissionErrors?.[caseId] ?? "";
    const path = new URL(context.getRequestUrl()).pathname;
    const isTargetStep = errorStep.length > 0 && path.endsWith(`/${errorStep}`);
    context.setData("submissionValidationStep", isTargetStep ? errorStep : "");
    context.setData(
      "cfeSubmissionError",
      readControlledWorkAnswers(session, caseId)["immigration-or-asylum"] !==
        undefined
        ? (session.controlledWorkSubmissionErrors?.[caseId] ?? "")
        : "",
    );
  };

  /**
   * Discards the case's session-only eligibility draft and prepared snapshot.
   * @param {Deps} _deps Forge effect dependencies
   * @param {EffectFunctionContext} context The Forge effect context
   * @returns {Promise<void>}
   */
  ClearDraftAnswers = async (
    _deps: Deps,
    context: EffectFunctionContext,
  ): Promise<void> => {
    const caseId = getCaseId(context);
    const session = getSession(context);
    if (session.financialEligibilityDrafts) {
      delete session.financialEligibilityDrafts[caseId];
    }
    if (session.casePatternDrafts) {
      delete session.casePatternDrafts[caseId];
    }
    clearControlledWorkAnswers(session, caseId);
    invalidatePreparedEligibilitySnapshot(session, caseId);
    clearEligibilitySubmissionError(session, caseId);
    if (session.controlledWorkSubmissionErrors) {
      delete session.controlledWorkSubmissionErrors[caseId];
    }
  };
  /* c8 ignore next */
}
