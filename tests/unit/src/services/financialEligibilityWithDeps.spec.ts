import { expect } from "chai";
import sinon from "sinon";
import { createTestEffectContext } from "@ministryofjustice/hmpps-forge/core/testing";
import type { Deps } from "#packages/cfe-eligibility-journey/src/api.js";
import type { FinancialEligibilitySession } from "#packages/cfe-eligibility-journey/src/context.type.js";
import { FinancialEligibilityEffectsWithDepsImpl } from "#src/services/financialEligibilityWithDeps.js";
import { CONTROLLED_WORK_DATA_KEYS } from "#packages/cfe-eligibility-journey/src/controlledWork/controlledWorkEffects.js";

const deps = {} as Deps;

describe("FinancialEligibilityEffectsWithDepsImpl", () => {
  it("loads ordinary case details without setting a legacy category answer", async () => {
    const loadCase = sinon.stub().resolves({
      reference: "CASE1",
      date_of_birth: "1990-01-01",
      category: "Debt",
    });
    const getFinancialEligibility = sinon.stub();
    const updateFinancialEligibility = sinon.stub();
    const getBenefitTypeSuggestions = sinon.stub().resolves([]);
    const apiService = {
      loadCase,
      getBenefitTypeSuggestions,
      getFinancialEligibility,
      updateFinancialEligibility,
    };
    const effects = new FinancialEligibilityEffectsWithDepsImpl(apiService);
    const context = createTestEffectContext({
      params: { caseId: "CASE1" },
      state: { authenticatedAxios: {} },
      session: {},
    });

    await effects.LoadCaseDetails(deps, context);

    expect(loadCase.calledOnce).to.equal(true);
    expect(context.getData("clientDateOfBirth")).to.equal("1990-01-01");
    expect(context.getAnswer("category")).to.equal(undefined);
    expect(getFinancialEligibility.called).to.equal(false);
    expect(updateFinancialEligibility.called).to.equal(false);
  });

  it("loads optional personal and adaptation details for case presentation", async () => {
    const loadCase = sinon.stub().resolves({
      reference: "CASE1",
      full_name: "Case record name",
      date_of_birth: "1990-01-01",
      personal_details: {},
      adaptation_details: {},
    });
    const personalDetails = { full_name: "Personal details name" };
    const adaptationDetails = { needs_interpreter: true };
    const loadPersonalDetails = sinon.stub().resolves(personalDetails);
    const loadAdaptationDetails = sinon.stub().resolves(adaptationDetails);
    const effects = new FinancialEligibilityEffectsWithDepsImpl({
      loadCase,
      loadPersonalDetails,
      loadAdaptationDetails,
      getBenefitTypeSuggestions: sinon.stub().resolves([]),
    });
    const context = createTestEffectContext({
      params: { caseId: "CASE1" },
      state: { authenticatedAxios: {} },
      session: {},
    });

    await effects.LoadCaseDetails(deps, context);

    expect(loadPersonalDetails.calledOnce).to.equal(true);
    expect(loadAdaptationDetails.calledOnce).to.equal(true);
    expect(context.getData("case")).to.include({
      full_name: "Personal details name",
    });
    expect(context.getData("personalDetails")).to.deep.equal(personalDetails);
    expect(context.getData("adaptationDetails")).to.deep.equal(
      adaptationDetails,
    );
  });

  it("rejects case loading when personal details are required but unavailable", async () => {
    const effects = new FinancialEligibilityEffectsWithDepsImpl({
      loadCase: sinon.stub().resolves({
        reference: "CASE1",
        personal_details: {},
      }),
      getBenefitTypeSuggestions: sinon.stub().resolves([]),
    });
    const context = createTestEffectContext({
      params: { caseId: "CASE1" },
      state: { authenticatedAxios: {} },
      session: {},
    });

    let error: unknown;
    try {
      await effects.LoadCaseDetails(deps, context);
    } catch (caught) {
      error = caught;
    }

    expect(error).to.be.instanceOf(Error);
    if (!(error instanceof Error)) {
      throw new Error("Expected case loading to reject with an Error");
    }
    expect(error.message).to.equal(
      "Personal details API is unavailable for loading case presentation data",
    );
  });

  it("rejects case loading when adaptation details are required but unavailable", async () => {
    const effects = new FinancialEligibilityEffectsWithDepsImpl({
      loadCase: sinon.stub().resolves({
        reference: "CASE1",
        adaptation_details: {},
      }),
      getBenefitTypeSuggestions: sinon.stub().resolves([]),
    });
    const context = createTestEffectContext({
      params: { caseId: "CASE1" },
      state: { authenticatedAxios: {} },
      session: {},
    });

    let error: unknown;
    try {
      await effects.LoadCaseDetails(deps, context);
    } catch (caught) {
      error = caught;
    }

    expect(error).to.be.instanceOf(Error);
    if (!(error instanceof Error)) {
      throw new Error("Expected case loading to reject with an Error");
    }
    expect(error.message).to.equal(
      "Adaptation details API is unavailable for loading case presentation data",
    );
  });

  it("rejects case loading when authenticated API middleware is unavailable", async () => {
    const effects = new FinancialEligibilityEffectsWithDepsImpl({
      loadCase: sinon.stub(),
      getBenefitTypeSuggestions: sinon.stub().resolves([]),
    });
    const context = createTestEffectContext({
      params: { caseId: "CASE1" },
      session: {},
    });

    try {
      await effects.LoadCaseDetails(deps, context);
      expect.fail("expected case loading to reject");
    } catch (error) {
      expect(error).to.be.instanceOf(Error);
      expect((error as Error).message).to.equal(
        "Authenticated API middleware is not available for loading case details",
      );
    }
  });

  it("discards a prepared assessment when the client's date of birth changes", async () => {
    const session: Record<string, unknown> = {
      controlledWorkAssessments: {
        CASE1: { clientDateOfBirth: "1980-01-01" },
      },
    };
    const effects = new FinancialEligibilityEffectsWithDepsImpl({
      loadCase: sinon.stub().resolves({
        reference: "CASE1",
        date_of_birth: "1990-01-01",
      }),
      getBenefitTypeSuggestions: sinon.stub().resolves([]),
    });
    const context = createTestEffectContext({
      params: { caseId: "CASE1" },
      state: { authenticatedAxios: {} },
      session,
    });

    await effects.LoadCaseDetails(deps, context);

    const storedSession =
      context.getSession() as unknown as FinancialEligibilitySession;
    expect(storedSession.controlledWorkAssessments?.CASE1).to.equal(undefined);
  });

  it("loads CFE benefit suggestions into the Forge page data", async () => {
    const getBenefitTypeSuggestions = sinon
      .stub()
      .resolves(["Child Benefit", "Tax credits"]);
    const effects = new FinancialEligibilityEffectsWithDepsImpl({
      loadCase: sinon.stub(),
      getBenefitTypeSuggestions,
    });
    const context = createTestEffectContext({ session: {} });

    await effects.LoadBenefitSuggestions(deps, context);

    expect(getBenefitTypeSuggestions.calledOnce).to.equal(true);
    expect(context.getData("controlledWorkBenefitSuggestions")).to.deep.equal([
      "Child Benefit",
      "Tax credits",
    ]);
  });

  it("initializes the current case draft without changing journey answers", async () => {
    const effects = new FinancialEligibilityEffectsWithDepsImpl({
      loadCase: sinon.stub(),
      getBenefitTypeSuggestions: sinon.stub().resolves([]),
    });
    const session = {
      financialEligibilityDrafts: {
        CASE2: { partner: "yes" },
      },
    };
    const context = createTestEffectContext({
      params: { caseId: "CASE1" },
      answers: {
        "immigration-or-asylum": "no",
        partner: "yes",
        unrelatedAnswer: "preserved",
      },
      session,
    });

    await effects.RestoreCaseDraft(deps, context);

    expect(session.financialEligibilityDrafts).to.deep.equal({
      CASE1: {},
      CASE2: { partner: "yes" },
    });
    expect(context.getAnswer("immigration-or-asylum")).to.equal("no");
    expect(context.getAnswer("partner")).to.equal("yes");
    expect(context.getAnswer("unrelatedAnswer")).to.equal("preserved");
  });

  it("sends an incomplete controlled-work review to its earliest missing question", async () => {
    const effects = new FinancialEligibilityEffectsWithDepsImpl({
      loadCase: sinon.stub(),
      getBenefitTypeSuggestions: sinon.stub().resolves([]),
    });
    const context = createTestEffectContext({
      params: { caseId: "CASE1" },
      data: {
        clientDateOfBirth: "1990-01-01",
        [CONTROLLED_WORK_DATA_KEYS.childcareEligible]: false,
      },
      session: {
        financialEligibilityDrafts: {
          CASE1: {
            "immigration-or-asylum": "yes",
            "immigration-or-asylum-type": "asylum",
          },
        },
      },
    });

    await effects.ValidateDraftAnswers(deps, context);

    expect(context.getData("submissionMissingStep")).to.equal("asylum-support");
  });

  it("does not mark incomplete controlled-work answers ready for payload construction", async () => {
    const effects = new FinancialEligibilityEffectsWithDepsImpl({
      loadCase: sinon.stub(),
      getBenefitTypeSuggestions: sinon.stub().resolves([]),
    });
    const context = createTestEffectContext({
      params: { caseId: "CASE1" },
      data: {
        clientDateOfBirth: "1990-01-01",
        [CONTROLLED_WORK_DATA_KEYS.childcareEligible]: false,
      },
      session: {
        financialEligibilityDrafts: {
          CASE1: {
            "immigration-or-asylum": "yes",
            "immigration-or-asylum-type": "asylum",
          },
        },
      },
    });

    await effects.PrepareSubmission(deps, context);

    const session =
      context.getSession() as unknown as FinancialEligibilitySession;
    expect(context.getData("submissionMissingStep")).to.equal("asylum-support");
    expect(session.controlledWorkAssessments?.CASE1).to.equal(undefined);
  });

  it("returns an empty draft to the first controlled-work question", async () => {
    const effects = new FinancialEligibilityEffectsWithDepsImpl({
      loadCase: sinon.stub(),
      getBenefitTypeSuggestions: sinon.stub().resolves([]),
    });
    const session: Record<string, unknown> = {};
    const context = createTestEffectContext({
      params: { caseId: "CASE1" },
      session,
    });

    await effects.ValidateDraftAnswers(deps, context);

    expect(context.getData("submissionMissingStep")).to.equal(
      "immigration-or-asylum",
    );
    expect(context.getData("submissionValidationStep")).to.equal(
      "immigration-or-asylum",
    );
    const storedSession =
      context.getSession() as unknown as FinancialEligibilitySession;
    expect(storedSession.eligibilitySubmissionErrors?.CASE1).to.equal(
      "immigration-or-asylum",
    );
  });

  it("does not prepare an empty draft", async () => {
    const apiService = {
      loadCase: sinon.stub(),
      getBenefitTypeSuggestions: sinon.stub().resolves([]),
      getFinancialEligibility: sinon.stub(),
      updateFinancialEligibility: sinon.stub(),
    };
    const effects = new FinancialEligibilityEffectsWithDepsImpl(apiService);
    const session: Record<string, unknown> = {
      controlledWorkAssessments: { CASE1: {} },
      controlledWorkSubmissionErrors: { CASE1: "stale error" },
    };
    const context = createTestEffectContext({
      params: { caseId: "CASE1" },
      session,
    });

    await effects.PrepareSubmission(deps, context);

    const storedSession =
      context.getSession() as unknown as FinancialEligibilitySession;
    expect(storedSession.controlledWorkAssessments?.CASE1).to.equal(undefined);
    expect(storedSession.controlledWorkSubmissionErrors?.CASE1).to.equal(
      "stale error",
    );
    expect(context.getData("submissionMissingStep")).to.equal(
      "immigration-or-asylum",
    );
    expect(context.getData("submissionValidationStep")).to.equal(
      "immigration-or-asylum",
    );
    expect(apiService.getFinancialEligibility.called).to.equal(false);
    expect(apiService.updateFinancialEligibility.called).to.equal(false);
  });

  it("clears only the current case draft and its preparation state on discard", async () => {
    const effects = new FinancialEligibilityEffectsWithDepsImpl({
      loadCase: sinon.stub(),
      getBenefitTypeSuggestions: sinon.stub().resolves([]),
    });
    const session: Record<string, unknown> = {
      financialEligibilityDrafts: {
        CASE1: { "immigration-or-asylum": "yes" },
        CASE2: { "immigration-or-asylum": "no" },
      },
      casePatternDrafts: {
        CASE1: { assets: { bank_accounts: [] } },
        CASE2: { assets: { bank_accounts: [] } },
      },
      controlledWorkAnswers: {
        CASE1: { "immigration-or-asylum": "yes" },
        CASE2: { "immigration-or-asylum": "no" },
      },
      controlledWorkChangeLoops: { CASE1: {}, CASE2: {} },
      eligibilitySubmissionErrors: {
        CASE1: "asylum-support",
        CASE2: "applicant",
      },
      controlledWorkSubmissionErrors: {
        CASE1: "stale error",
        CASE2: "other error",
      },
    };
    const context = createTestEffectContext({
      params: { caseId: "CASE1" },
      session,
    });

    await effects.ClearDraftAnswers(deps, context);

    const storedSession =
      context.getSession() as unknown as FinancialEligibilitySession;
    expect(storedSession.financialEligibilityDrafts.CASE1).to.equal(undefined);
    expect(storedSession.financialEligibilityDrafts.CASE2).to.deep.equal({
      "immigration-or-asylum": "no",
    });
    expect(storedSession.eligibilitySubmissionErrors).to.deep.equal({
      CASE2: "applicant",
    });
    expect(storedSession.controlledWorkSubmissionErrors).to.deep.equal({
      CASE2: "other error",
    });
    expect(storedSession.casePatternDrafts?.CASE1).to.equal(undefined);
    expect(storedSession.casePatternDrafts?.CASE2).to.deep.equal({
      assets: { bank_accounts: [] },
    });
    expect(storedSession.controlledWorkAnswers?.CASE1).to.equal(undefined);
    expect(storedSession.controlledWorkAnswers?.CASE2).to.deep.equal({
      "immigration-or-asylum": "no",
    });
    expect(storedSession.controlledWorkChangeLoops?.CASE1).to.equal(undefined);
    expect(storedSession.controlledWorkChangeLoops?.CASE2).to.deep.equal({});
  });

  it("restores a submission error only for a controlled-work answer", async () => {
    const effects = new FinancialEligibilityEffectsWithDepsImpl({
      loadCase: sinon.stub(),
      getBenefitTypeSuggestions: sinon.stub().resolves([]),
    });
    const context = createTestEffectContext({
      params: { caseId: "CASE1" },
      session: {
        financialEligibilityDrafts: {
          CASE1: { "immigration-or-asylum": "yes" },
        },
        eligibilitySubmissionErrors: { CASE1: "asylum-support" },
        controlledWorkSubmissionErrors: { CASE1: "Safe service error" },
      },
      url: "https://example.test/case/CASE1/asylum-support",
    });

    await effects.RestoreSubmissionError(deps, context);

    expect(context.getData("submissionValidationStep")).to.equal(
      "asylum-support",
    );
    expect(context.getData("cfeSubmissionError")).to.equal(
      "Safe service error",
    );
  });
});
