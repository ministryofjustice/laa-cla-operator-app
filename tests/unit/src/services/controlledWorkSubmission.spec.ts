import { expect } from "chai";
import sinon from "sinon";
import { createTestEffectContext } from "@ministryofjustice/hmpps-forge/core/testing";
import type { Deps } from "#packages/cfe-eligibility-journey/src/api.js";
import type { FinancialEligibilitySession } from "#packages/cfe-eligibility-journey/src/context.type.js";
import { invalidatePreparedEligibilitySnapshot } from "#packages/cfe-eligibility-journey/src/draftState.js";
import {
  CfeClient,
  CfeClientError,
  type CfeClientErrorCode,
  type CfeAssessmentResponse,
} from "#src/services/cfeClient.js";
import { FinancialEligibilityEffectsWithDepsImpl } from "#src/services/financialEligibilityWithDeps.js";
import {
  getBreakdown,
  getRemarks,
  getSummaryTotals,
} from "#src/services/cfeResultDisplay.js";

const proceeding = {
  ccms_code: "SE003",
  client_involvement_type: "A",
  upper_threshold: 10000,
  lower_threshold: 0,
  result: "eligible",
} as const;
const response: CfeAssessmentResponse = {
  timestamp: "2026-11-05T00:00:00Z",
  version: "7",
  success: true,
  result_summary: {
    overall_result: {
      result: "eligible",
      capital_contribution: 0,
      income_contribution: 0,
      proceeding_types: [proceeding],
    },
    gross_income: {
      total_gross_income: 0,
      combined_total_gross_income: 0,
      proceeding_types: [proceeding],
    },
    disposable_income: {},
    capital: {},
  },
  assessment: { remarks: { capital: { warning: ["Check evidence"] } } },
};

const deps = {} as Deps;

function setup(dob = "2020-01-01") {
  const client = sinon.createStubInstance(CfeClient);
  client.submitAssessment.resolves(response);
  const effects = new FinancialEligibilityEffectsWithDepsImpl(
    {
      loadCase: sinon.stub(),
      getBenefitTypeSuggestions: sinon.stub().resolves([]),
    },
    () => client,
  );
  const context = createTestEffectContext({
    params: { caseId: "CASE1" },
    data: { clientDateOfBirth: dob },
    session: {
      financialEligibilityDrafts: {
        CASE1: {
          "immigration-or-asylum": "no",
          "controlled-legal-representation": "yes",
        },
      },
    },
  });
  const session =
    context.getSession() as unknown as FinancialEligibilitySession;
  return { client, context, effects, session };
}

describe("controlled-work CFE submission", () => {
  it("submits session answers once, stores the response, and never submits on result access", async () => {
    const { client, context, effects, session } = setup();
    session.controlledWorkAssessments = {};
    session.controlledWorkSubmissionErrors = { CASE1: "stale error" };
    await effects.PrepareSubmission(deps, context);
    expect(client.submitAssessment.calledOnce).to.equal(true);
    expect(session.controlledWorkSubmissionErrors?.CASE1).to.equal(undefined);
    expect(
      client.submitAssessment.firstCall.args[0].applicant.date_of_birth,
    ).to.equal("2020-01-01");
    expect(session.controlledWorkAssessments?.CASE1?.response).to.deep.equal(
      response,
    );
    expect(session.controlledWorkAssessments?.CASE1?.request).to.deep.equal(
      client.submitAssessment.firstCall.args[0],
    );
    const assessmentId = session.controlledWorkAssessments?.CASE1?.assessmentId;
    await effects.CheckPreparedSubmission(deps, context);
    await effects.CheckPreparedSubmission(deps, context);
    session.controlledWorkSubmissionErrors = { CASE1: "stale error" };
    await effects.PrepareSubmission(deps, context);
    expect(client.submitAssessment.calledOnce).to.equal(true);
    expect(session.controlledWorkSubmissionErrors?.CASE1).to.equal(undefined);
    expect(session.controlledWorkAssessments?.CASE1?.assessmentId).to.equal(
      assessmentId,
    );
    expect(context.getData("preparedSubmissionExists")).to.equal(true);
    expect(context.getData("cfeOverallResult")).to.equal("Eligible");
    expect(context.getData("cfeSummaryTotals")).to.deep.equal([
      { label: "Gross monthly income", amount: "£0", status: "default" },
    ]);
  });

  it("invalidates results on answer, row, and DOB changes", async () => {
    for (const change of ["answer", "row", "dob"]) {
      const { context, effects, session } = setup();
      await effects.PrepareSubmission(deps, context);
      if (change === "answer")
        session.financialEligibilityDrafts.CASE1["immigration-or-asylum"] =
          "yes";
      if (change === "row")
        session.casePatternDrafts = {
          CASE1: { assets: { bank_accounts: [{ amount: "1" }] } },
        };
      if (change === "dob") context.setData("clientDateOfBirth", "2021-01-01");
      if (change !== "dob")
        invalidatePreparedEligibilitySnapshot(session, "CASE1");
      await effects.CheckPreparedSubmission(deps, context);
      expect(session.controlledWorkAssessments?.CASE1, change).to.equal(
        undefined,
      );
    }
  });

  it("uses the default CFE client factory for a valid submission", async () => {
    const savedOrigin = process.env.CFE_API_BASE_URL;
    process.env.CFE_API_BASE_URL =
      "https://cfe-civil-staging.cloud-platform.service.justice.gov.uk";
    const fetchStub = sinon.stub(globalThis, "fetch").resolves(
      new Response(JSON.stringify(response), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    try {
      const { context, session } = setup();
      const effects = new FinancialEligibilityEffectsWithDepsImpl({
        loadCase: sinon.stub(),
        getBenefitTypeSuggestions: sinon.stub().resolves([]),
      });

      await effects.PrepareSubmission(deps, context);

      expect(fetchStub.calledOnce).to.equal(true);
      expect(session.controlledWorkAssessments?.CASE1).to.not.equal(undefined);
    } finally {
      fetchStub.restore();
      if (savedOrigin === undefined) delete process.env.CFE_API_BASE_URL;
      else process.env.CFE_API_BASE_URL = savedOrigin;
    }
  });

  it("rejects a prepared result when its saved date of birth is not current", async () => {
    const effects = new FinancialEligibilityEffectsWithDepsImpl({
      loadCase: sinon.stub(),
      getBenefitTypeSuggestions: sinon.stub().resolves([]),
    });
    const context = createTestEffectContext({
      params: { caseId: "CASE1" },
      data: { clientDateOfBirth: 12 },
      session: {
        controlledWorkAssessments: {
          CASE1: { clientDateOfBirth: undefined },
        },
      },
    });

    await effects.CheckPreparedSubmission(deps, context);

    expect(context.getData("preparedSubmissionExists")).to.equal(false);
  });

  it("does not submit an invalid payload", async () => {
    const { client, context, effects } = setup("invalid");
    await effects.PrepareSubmission(deps, context);
    expect(client.submitAssessment.called).to.equal(false);
    expect(context.getData("submissionMissingStep"))
      .to.be.a("string")
      .and.not.equal("");
  });

  it("returns a safe message when a completed route cannot be mapped", async () => {
    const client = sinon.createStubInstance(CfeClient);
    const effects = new FinancialEligibilityEffectsWithDepsImpl(
      {
        loadCase: sinon.stub(),
        getBenefitTypeSuggestions: sinon.stub().resolves([]),
      },
      () => client,
    );
    const context = createTestEffectContext({
      params: { caseId: "CASE1" },
      data: { clientDateOfBirth: "1980-01-01" },
      session: {
        financialEligibilityDrafts: {
          CASE1: {
            "immigration-or-asylum": "no",
            partner: "no",
            passporting: "yes",
            "property-owned": "none",
            "additional-property-owned": "none",
            investments_relevant: "no",
            valuables_relevant: "no",
            "assets-completed": "yes",
          },
        },
        casePatternDrafts: {
          CASE1: { assets: { bank_accounts: [{ amount: "sensitive value" }] } },
        },
      },
    });
    await effects.PrepareSubmission(deps, context);
    const session =
      context.getSession() as unknown as FinancialEligibilitySession;
    expect(client.submitAssessment.called).to.equal(false);
    expect(context.getData("cfeSubmissionFailed")).to.equal(true);
    expect(session.controlledWorkSubmissionErrors?.CASE1).not.to.include(
      "sensitive value",
    );
  });

  it("does not display a stale submission error on an empty draft", async () => {
    const { effects } = setup();
    const context = createTestEffectContext({
      params: { caseId: "CASE1" },
      session: {
        controlledWorkSubmissionErrors: {
          CASE1: "A previous assessment failed.",
        },
      },
    });
    await effects.RestoreSubmissionError(deps, context);
    expect(context.getData("cfeSubmissionError")).to.equal("");
  });

  for (const code of [
    "configuration",
    "timeout",
    "network",
    "http",
    "invalid-response",
  ] as CfeClientErrorCode[]) {
    it(`shows a safe ${code} failure without retrying`, async () => {
      const { client, context, effects, session } = setup();
      client.submitAssessment.rejects(
        new CfeClientError(code, "sensitive answer"),
      );
      await effects.PrepareSubmission(deps, context);
      expect(client.submitAssessment.calledOnce).to.equal(true);
      expect(context.getData("cfeSubmissionFailed")).to.equal(true);
      expect(session.controlledWorkSubmissionErrors?.CASE1).not.to.include(
        "sensitive answer",
      );
      expect(session.controlledWorkAssessments?.CASE1).to.equal(undefined);
    });
  }

  for (const environment of ["production", "test"]) {
    it(`only exposes inspection data outside production (${environment})`, async () => {
      const saved = process.env.NODE_ENV;
      process.env.NODE_ENV = environment;
      try {
        const { context, effects } = setup();
        await effects.PrepareSubmission(deps, context);
        await effects.CheckPreparedSubmission(deps, context);
        expect(context.getData("cfeInspectionEnabled")).to.equal(
          environment !== "production",
        );
        expect(context.getData("cfeRequestJson") !== undefined).to.equal(
          environment !== "production",
        );
        expect(context.getData("cfeResponseJson") !== undefined).to.equal(
          environment !== "production",
        );
      } finally {
        if (saved === undefined) delete process.env.NODE_ENV;
        else process.env.NODE_ENV = saved;
      }
    });
  }
});

describe("CFE result display", () => {
  it("displays returned values and remarks without inventing omitted components", () => {
    const breakdown = getBreakdown(response);
    expect(
      breakdown
        .flatMap(({ items }) => items)
        .some(({ label }) => label === "Assessed capital"),
    ).to.equal(false);
    expect(
      breakdown
        .flatMap(({ items }) => items)
        .some(({ amount }) => amount === "£0.00"),
    ).to.equal(true);
    expect(getSummaryTotals(response)).to.deep.equal([
      { label: "Gross monthly income", amount: "£0", status: "default" },
    ]);
    expect(getRemarks(response)).to.deep.equal([
      { label: "capital.warning", detail: '["Check evidence"]' },
    ]);
  });

  it("omits empty remarks and displays returned strings and sufficiently sized arrays", () => {
    const remarksResponse: CfeAssessmentResponse = {
      ...response,
      assessment: {
        remarks: {
          nested: {
            explanation: "Check the evidence",
            empty: "",
            short: [],
            items: ["single"],
          },
        },
      },
    };

    expect(getRemarks({ ...response, assessment: {} })).to.deep.equal([]);
    expect(getRemarks(remarksResponse)).to.deep.equal([
      { label: "nested.explanation", detail: "Check the evidence" },
      { label: "nested.items", detail: '["single"]' },
    ]);
  });

  it("marks only categories reported as ineligible, without treating missing or uncalculated results as ineligible", () => {
    for (const ineligibleCategory of [
      "gross_income",
      "disposable_income",
      "capital",
    ] as const) {
      const ineligible = { ...proceeding, result: "ineligible" as const };
      const result: CfeAssessmentResponse = {
        ...response,
        result_summary: {
          ...response.result_summary,
          gross_income: {
            ...response.result_summary.gross_income,
            proceeding_types:
              ineligibleCategory === "gross_income"
                ? [ineligible]
                : [proceeding],
          },
          disposable_income: {
            total_disposable_income: 100,
            proceeding_types:
              ineligibleCategory === "disposable_income"
                ? [ineligible]
                : [{ ...proceeding, result: "not_calculated" }],
          },
          capital: {
            assessed_capital: 200,
            ...(ineligibleCategory === "capital"
              ? { proceeding_types: [ineligible] }
              : {}),
          },
        },
      };
      expect(
        getSummaryTotals(result).map(({ status }) => status),
      ).to.deep.equal(
        ["gross_income", "disposable_income", "capital"].map((category) =>
          category === ineligibleCategory ? "ineligible" : "default",
        ),
      );
    }
  });
});
