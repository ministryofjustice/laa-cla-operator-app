import { randomUUID } from "node:crypto";
import type { EffectFunctionContext } from "@ministryofjustice/hmpps-forge/core";
import type {
  Deps,
  FinancialEligibilityEffectsWithDeps,
} from "#packages/cfe-eligibility-journey/src/api.js";
import { getOrMigrateCasePatternDrafts } from "#packages/cfe-eligibility-journey/src/casePatternDrafts.js";
import { clearControlledWorkAnswers } from "#packages/cfe-eligibility-journey/src/controlledWork/controlledWorkSession.js";
import {
  CLIENT_DATE_OF_BIRTH_DATA_KEY,
  type EligibilityAnswerSnapshot,
  type PropertyAnswer,
  createEligibilityAnswerSnapshot,
  findFirstMissingEligibilityAnswer,
  isEligibilityAnswerCode,
} from "#packages/cfe-eligibility-journey/src/index.js";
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
import type { CaseDetails } from "#types/api-types.js";
import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import { normaliseSelectedCheckbox } from "#src/scripts/helpers/index.js";
import type { loadCase } from "#src/services/api/caseDetailsService.js";
import type { getBenefitTypeSuggestions } from "#src/services/cfeBenefitTypesClient.js";
import { CfeClient, CfeClientError } from "#src/services/cfeClient.js";
import { buildControlledWorkCfeAssessmentFromSession } from "#src/services/cfeControlledWorkPayload.js";
import { ControlledWorkCfePayloadError } from "#src/services/cfeControlledWorkPayloadTypes.js";
import { getBreakdown, getRemarks } from "#src/services/cfeResultDisplay.js";

const PROPERTY_PATTERN_CODE = "properties";
const PROPERTY_COLLECTION_CODE = "propertySet";

interface HostApiService {
  loadCase: typeof loadCase;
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
 * Gets property draft entries for a case.
 * @param {FinancialEligibilitySession} session The current session
 * @param {string} caseId The case identifier
 * @returns {PropertyAnswer[]} The saved property entries
 */
function getCaseProperties(
  session: FinancialEligibilitySession,
  caseId: string,
): PropertyAnswer[] {
  const propertyPatternDrafts = getOrMigrateCasePatternDrafts(session, caseId)[
    PROPERTY_PATTERN_CODE
  ];
  const collection = propertyPatternDrafts?.[PROPERTY_COLLECTION_CODE];
  return Array.isArray(collection) ? (collection as PropertyAnswer[]) : [];
}

/**
 * Clears answer values belonging to the eligibility journey.
 * @param {EffectFunctionContext} context The Forge effect context
 * @returns {void}
 */
function clearJourneyAnswers(context: EffectFunctionContext): void {
  for (const code of Object.keys(context.getAllAnswers())) {
    if (isEligibilityAnswerCode(code)) context.clearAnswer(code);
  }
}

/**
 * Stores the missing-answer result for redirects and inline validation messages.
 * @param {EffectFunctionContext} context The Forge effect context
 * @param {FinancialEligibilitySession} session The current session
 * @param {string} caseId The case identifier
 * @param {ReturnType<typeof findFirstMissingEligibilityAnswer>} missing The first missing answer
 * @returns {void}
 */
function setValidationResult(
  context: EffectFunctionContext,
  session: FinancialEligibilitySession,
  caseId: string,
  missing: ReturnType<typeof findFirstMissingEligibilityAnswer>,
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
  if (answers["immigration-or-asylum"] === undefined) return undefined;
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

    const caseDetails = await this.apiService.loadCase(
      axiosMiddleware as AxiosInstanceWrapper,
      caseId,
    );
    const session = getSession(context);
    const savedAssessment = session.controlledWorkAssessments?.[caseId];
    if (
      savedAssessment !== undefined &&
      savedAssessment.clientDateOfBirth !== caseDetails.date_of_birth
    ) {
      delete session.controlledWorkAssessments?.[caseId];
    }
    context.setData("case", caseDetails);
    context.setData("caseDetails", { status: "success", data: caseDetails });
    context.setData(
      CLIENT_DATE_OF_BIRTH_DATA_KEY,
      caseDetails.date_of_birth ?? null,
    );
    if (typeof caseDetails.category === "string") {
      context.setAnswer("category", caseDetails.category.toLowerCase());
    } else {
      context.clearAnswer("category");
    }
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
   * Restores the case's session-only draft and removes answers from other cases.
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
    clearJourneyAnswers(context);

    session.financialEligibilityDrafts ??= {};
    const draft = session.financialEligibilityDrafts[caseId] ?? {};
    session.financialEligibilityDrafts[caseId] = draft;
    for (const [code, value] of Object.entries(draft)) {
      if (isEligibilityAnswerCode(code)) context.setAnswer(code, value);
    }

    const caseDetails = context.getData<CaseDetails | undefined>("case");
    if (typeof caseDetails?.category === "string") {
      context.setAnswer("category", caseDetails.category.toLowerCase());
    }
    context.setData(
      "propertiesStepPath",
      context.getAnswer("has-partner") === "yes"
        ? "client-partner-properties"
        : "properties",
    );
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
    const controlledWorkMissing = controlledWorkMissingAnswer(
      context,
      session,
      caseId,
    );
    if (
      readControlledWorkAnswers(session, caseId)["immigration-or-asylum"] !==
      undefined
    ) {
      setValidationResult(context, session, caseId, controlledWorkMissing);
      return;
    }
    const missing = findFirstMissingEligibilityAnswer(
      context.getAllAnswers(),
      getCaseProperties(session, caseId),
    );
    setValidationResult(context, session, caseId, missing);
  };

  /**
   * Creates the session-only answer snapshot after validating all active answers.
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
    if (
      readControlledWorkAnswers(session, caseId)["immigration-or-asylum"] !==
      undefined
    ) {
      setValidationResult(context, session, caseId, controlledWorkMissing);
      if (controlledWorkMissing) {
        invalidatePreparedEligibilitySnapshot(session, caseId);
        if (session.controlledWorkAssessments)
          {delete session.controlledWorkAssessments[caseId];}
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
        if (session.controlledWorkSubmissionErrors)
          {delete session.controlledWorkSubmissionErrors[caseId];}
        context.setData("cfeSubmissionFailed", false);
        return;
      }
      if (session.controlledWorkAssessments)
        {delete session.controlledWorkAssessments[caseId];}
      if (session.controlledWorkSubmissionErrors)
        {delete session.controlledWorkSubmissionErrors[caseId];}
      try {
        const request = buildControlledWorkCfeAssessmentFromSession(
          session,
          caseId,
          dateOfBirth,
          new Date(),
        );
        const response = await this.createCfeClient().submitAssessment(request);
        if (typeof dateOfBirth !== "string") {
          throw new ControlledWorkCfePayloadError(
            "invalid_date_of_birth",
            "Invalid client date of birth",
          );
        }
        session.controlledWorkAssessments ??= {};
        session.controlledWorkAssessments[caseId] = {
          assessmentId: randomUUID(),
          clientDateOfBirth: dateOfBirth,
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
      return;
    }
    const answers = context.getAllAnswers();
    const properties = getCaseProperties(session, caseId);
    const missing = findFirstMissingEligibilityAnswer(answers, properties);
    setValidationResult(context, session, caseId, missing);

    if (missing) {
      invalidatePreparedEligibilitySnapshot(session, caseId);
      return;
    }

    const snapshot: EligibilityAnswerSnapshot = createEligibilityAnswerSnapshot(
      caseId,
      answers,
      properties,
      context.getData(CLIENT_DATE_OF_BIRTH_DATA_KEY),
    );
    session.preparedEligibilitySnapshots ??= {};
    session.preparedEligibilitySnapshots[caseId] = snapshot;
  };

  /**
   * Checks that the current case still has a valid prepared snapshot.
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
    if (
      readControlledWorkAnswers(session, caseId)["immigration-or-asylum"] !==
      undefined
    ) {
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
      if (!exists && session.controlledWorkAssessments)
        {delete session.controlledWorkAssessments[caseId];}
      if (exists && prepared !== undefined) {
        context.setData(
          "cfeOverallResult",
          prepared.response.result_summary.overall_result.result,
        );
        context.setData(
          "cfeBreakdown",
          getBreakdown(prepared.response).flatMap(({ section, items }) =>
            items.map(({ label, amount }) => ({
              label: `${section}: ${label}`,
              amount,
            })),
          ),
        );
        context.setData("cfeRemarks", getRemarks(prepared.response));
        context.setData(
          "cfeProceedings",
          prepared.response.result_summary.overall_result.proceeding_types,
        );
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
      return;
    }
    const snapshot = session.preparedEligibilitySnapshots?.[caseId];
    const currentDob = context.getData(CLIENT_DATE_OF_BIRTH_DATA_KEY);
    const hasCurrentDob =
      typeof currentDob === "string"
        ? snapshot?.clientDateOfBirth === currentDob
        : snapshot?.clientDateOfBirth === undefined;
    const exists =
      snapshot?.schemaVersion === 1 &&
      snapshot.caseId === caseId &&
      hasCurrentDob;

    if (!exists) invalidatePreparedEligibilitySnapshot(session, caseId);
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
      readControlledWorkAnswers(session, caseId)["immigration-or-asylum"] !== undefined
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

  /**
   * Saves posted eligibility answers to the current case's session-only draft.
   * @param {Deps} _deps Forge effect dependencies
   * @param {EffectFunctionContext} context The Forge effect context
   * @returns {Promise<void>}
   */
  SaveNewAnswerIfAnswered = async (
    _deps: Deps,
    context: EffectFunctionContext,
  ): Promise<void> => {
    const caseId = getCaseId(context);
    const session = getSession(context);
    session.financialEligibilityDrafts ??= {};
    const draft = session.financialEligibilityDrafts[caseId] ?? {};
    session.financialEligibilityDrafts[caseId] = draft;
    const postData = context.getAllPostData();
    let updated = false;

    for (const [code, postedValue] of Object.entries(postData)) {
      if (
        !isEligibilityAnswerCode(code) ||
        postedValue === undefined ||
        postedValue === null
      ) {
        continue;
      }
      const value =
        code === "disregards"
          ? normaliseSelectedCheckbox(postedValue)
          : postedValue;
      draft[code] = value;
      context.setAnswer(code, value);
      updated = true;
    }

    if (updated) {
      invalidatePreparedEligibilitySnapshot(session, caseId);
      clearEligibilitySubmissionError(session, caseId);
    }
  };
}
