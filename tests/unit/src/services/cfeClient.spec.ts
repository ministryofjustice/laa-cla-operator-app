import assert from "node:assert/strict";
import { describe, it } from "mocha";
import {
  CfeClient,
  CfeClientError,
  getCfeOrigin,
  type CfeAssessmentResponse,
} from "#src/services/cfeClient.js";
import { createSyntheticCfeAssessment } from "#tests/unit/fixtures/cfeAssessmentRequest.js";

const DEFAULT_CFE_STAGING_ORIGIN =
  "https://cfe-civil-staging.cloud-platform.service.justice.gov.uk";

const proceedingResult = {
  ccms_code: "DA001",
  client_involvement_type: "A",
  upper_threshold: 10000,
  lower_threshold: 0,
  result: "eligible",
} as const;

const validResponse: CfeAssessmentResponse = {
  timestamp: "2026-11-05T00:00:00Z",
  version: "7",
  success: true,
  result_summary: {
    overall_result: {
      result: "eligible",
      capital_contribution: 0,
      income_contribution: 0,
      proceeding_types: [proceedingResult],
    },
    gross_income: {
      total_gross_income: 0,
      combined_total_gross_income: 0,
      proceeding_types: [proceedingResult],
    },
    disposable_income: { total_disposable_income: 0 },
    capital: { assessed_capital: 0 },
  },
  assessment: {
    id: "synthetic-test-id",
    level_of_help: "controlled",
    remarks: {},
  },
};

const response = (
  body: unknown,
  status = 200,
  contentType = "application/json",
): Response =>
  new Response(
    contentType === "application/json" ? JSON.stringify(body) : String(body),
    {
      status,
      headers: { "Content-Type": contentType },
    },
  );

describe("CfeClient", () => {
  it("requires a configured origin and rejects invalid addresses", () => {
    for (const address of [
      undefined,
      "",
      "not a URL",
      "http://example.test",
      "https://example.test/path",
      "https://example.test\\",
      "https://example.test ",
      "https://example.test?",
      "https://example.test#",
      "https://user:password@example.test",
    ]) {
      assert.throws(
        () => getCfeOrigin(address),
        (error: unknown) =>
          error instanceof CfeClientError && error.code === "configuration",
      );
    }
    assert.equal(
      getCfeOrigin(DEFAULT_CFE_STAGING_ORIGIN),
      DEFAULT_CFE_STAGING_ORIGIN,
    );
    assert.equal(
      getCfeOrigin("https://cfe-civil.cloud-platform.service.justice.gov.uk"),
      "https://cfe-civil.cloud-platform.service.justice.gov.uk",
    );
  });

  it("fails configuration when no origin is configured", () => {
    const saved = process.env.CFE_API_BASE_URL;
    delete process.env.CFE_API_BASE_URL;
    try {
      assert.throws(
        () => new CfeClient(),
        (error: unknown) =>
          error instanceof CfeClientError && error.code === "configuration",
      );
    } finally {
      if (saved === undefined) delete process.env.CFE_API_BASE_URL;
      else process.env.CFE_API_BASE_URL = saved;
    }
  });

  it("submits only the synthetic v7 controlled-work fixture to staging", async () => {
    const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
    const fetchImpl: typeof fetch = async (input, init) => {
      calls.push({ input, init });
      return response(validResponse);
    };
    const client = new CfeClient({
      baseUrl: DEFAULT_CFE_STAGING_ORIGIN,
      fetchImpl,
    });
    const request = createSyntheticCfeAssessment("2026-11-05");

    const result = await client.submitAssessment(request);

    assert.deepEqual(result, validResponse);
    assert.equal(calls.length, 1);
    assert.equal(
      calls[0].input,
      `${DEFAULT_CFE_STAGING_ORIGIN}/v7/assessments`,
    );
    assert.equal(calls[0].init?.method, "POST");
    assert.deepEqual(JSON.parse(String(calls[0].init?.body)), request);
    assert.deepEqual(calls[0].init?.headers, {
      Accept: "application/json",
      "Content-Type": "application/json",
    });
    assert.equal(request.assessment.level_of_help, "controlled");
    assert.equal(request.applicant.date_of_birth, "1980-01-01");
    assert.equal("client_reference_id" in request.assessment, false);
  });

  it("accepts the production CFE origin", () => {
    assert.doesNotThrow(
      () =>
        new CfeClient({
          baseUrl: "https://cfe-civil.cloud-platform.service.justice.gov.uk",
        }),
    );
  });

  it("rejects an invalid origin", () => {
    assert.throws(
      () => new CfeClient({ baseUrl: "https://example.test/path" }),
      (error: unknown) =>
        error instanceof CfeClientError && error.code === "configuration",
    );
  });

  it("rejects invalid request timeouts", () => {
    for (const timeoutMs of [0, 30_001, 1.5]) {
      assert.throws(
        () =>
          new CfeClient({
            baseUrl: DEFAULT_CFE_STAGING_ORIGIN,
            timeoutMs,
          }),
        (error: unknown) =>
          error instanceof CfeClientError && error.code === "configuration",
      );
    }
  });

  it("reports unexpected HTTP statuses without parsing a result", async () => {
    const client = new CfeClient({
      baseUrl: DEFAULT_CFE_STAGING_ORIGIN,
      fetchImpl: async () => response({ detail: "invalid" }, 422),
    });

    await assert.rejects(
      client.submitAssessment(createSyntheticCfeAssessment()),
      (error: unknown) =>
        error instanceof CfeClientError &&
        error.code === "http" &&
        error.status === 422,
    );
  });

  it("reports network failures explicitly", async () => {
    const client = new CfeClient({
      baseUrl: DEFAULT_CFE_STAGING_ORIGIN,
      fetchImpl: async () => {
        throw new TypeError("network unavailable");
      },
    });

    await assert.rejects(
      client.submitAssessment(createSyntheticCfeAssessment()),
      (error: unknown) =>
        error instanceof CfeClientError && error.code === "network",
    );
  });

  it("reports timeouts explicitly", async () => {
    const client = new CfeClient({
      baseUrl: DEFAULT_CFE_STAGING_ORIGIN,
      fetchImpl: async () => {
        throw new DOMException("timed out", "TimeoutError");
      },
    });

    await assert.rejects(
      client.submitAssessment(createSyntheticCfeAssessment()),
      (error: unknown) =>
        error instanceof CfeClientError && error.code === "timeout",
    );
  });

  it("rejects malformed or incomplete v7 responses", async () => {
    const client = new CfeClient({
      baseUrl: DEFAULT_CFE_STAGING_ORIGIN,
      fetchImpl: async () =>
        response({
          ...validResponse,
          result_summary: {
            ...validResponse.result_summary,
            overall_result: {
              ...validResponse.result_summary.overall_result,
              result: "success",
            },
          },
        }),
    });

    await assert.rejects(
      client.submitAssessment(createSyntheticCfeAssessment()),
      (error: unknown) =>
        error instanceof CfeClientError && error.code === "invalid-response",
    );
  });

  it("reports invalid JSON responses explicitly", async () => {
    const client = new CfeClient({
      baseUrl: DEFAULT_CFE_STAGING_ORIGIN,
      fetchImpl: async () => response("not json", 200, "text/plain"),
    });

    await assert.rejects(
      client.submitAssessment(createSyntheticCfeAssessment()),
      (error: unknown) =>
        error instanceof CfeClientError && error.code === "invalid-response",
    );
  });
});
