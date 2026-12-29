import assert from "node:assert/strict";
import { describe, it } from "mocha";
import { CfeClientError } from "#src/services/cfeClient.js";
import { getBenefitTypeSuggestions } from "#src/services/cfeBenefitTypesClient.js";

const DEFAULT_CFE_STAGING_ORIGIN =
  "https://cfe-civil-staging.cloud-platform.service.justice.gov.uk";

const response = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

describe("CFE benefit type client", () => {
  it("requires an origin and accepts both deployment addresses", async () => {
    const saved = process.env.CFE_API_BASE_URL;
    delete process.env.CFE_API_BASE_URL;
    try {
      for (const baseUrl of [
        undefined,
        "",
        "invalid",
        "http://example.test",
        "https://example.test/path",
        "https://user:password@example.test",
      ]) {
        await assert.rejects(
          getBenefitTypeSuggestions({
            baseUrl,
            fetchImpl: async () => response([]),
          }),
          (error: unknown) =>
            error instanceof CfeClientError && error.code === "configuration",
        );
      }
      for (const baseUrl of [
        DEFAULT_CFE_STAGING_ORIGIN,
        "https://cfe-civil.cloud-platform.service.justice.gov.uk",
      ]) {
        assert.deepEqual(
          await getBenefitTypeSuggestions({
            baseUrl,
            fetchImpl: async () => response([]),
          }),
          [],
        );
      }
    } finally {
      if (saved === undefined) delete process.env.CFE_API_BASE_URL;
      else process.env.CFE_API_BASE_URL = saved;
    }
  });

  it("loads applicable unique benefit names from the staging reference endpoint", async () => {
    const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
    const benefitTypes = [
      { name: "Child Benefit", label: "child_benefit" },
      { name: "Universal Credit", label: "universal_credit" },
      {
        name: "Excluded benefit",
        label: "other",
        exclude_from_gross_income: true,
      },
      { name: "Child Benefit", label: "child_benefit_alias" },
    ];

    const suggestions = await getBenefitTypeSuggestions({
      baseUrl: DEFAULT_CFE_STAGING_ORIGIN,
      fetchImpl: async (input, init) => {
        calls.push({ input, init });
        return response(benefitTypes);
      },
    });

    assert.deepEqual(suggestions, ["Child Benefit"]);
    assert.equal(calls.length, 1);
    assert.equal(
      calls[0].input,
      `${DEFAULT_CFE_STAGING_ORIGIN}/state_benefit_type`,
    );
    assert.equal(calls[0].init?.method, "GET");
    assert.deepEqual(calls[0].init?.headers, { Accept: "application/json" });
  });

  it("rejects malformed state-benefit reference responses", async () => {
    await assert.rejects(
      getBenefitTypeSuggestions({
        baseUrl: DEFAULT_CFE_STAGING_ORIGIN,
        fetchImpl: async () => response([{ name: "Child Benefit" }]),
      }),
      (error: unknown) =>
        error instanceof CfeClientError && error.code === "invalid-response",
    );
  });

  it("rejects invalid timeouts before making a request", async () => {
    for (const timeoutMs of [0, 30_001, 1.5]) {
      await assert.rejects(
        getBenefitTypeSuggestions({
          baseUrl: DEFAULT_CFE_STAGING_ORIGIN,
          timeoutMs,
          fetchImpl: async () => response([]),
        }),
        (error: unknown) =>
          error instanceof CfeClientError && error.code === "configuration",
      );
    }
  });

  it("classifies benefit reference request failures", async () => {
    for (const [failure, code] of [
      [new TypeError("network unavailable"), "network"],
      [new DOMException("timed out", "TimeoutError"), "timeout"],
      [new DOMException("aborted", "AbortError"), "timeout"],
    ] as const) {
      await assert.rejects(
        getBenefitTypeSuggestions({
          baseUrl: DEFAULT_CFE_STAGING_ORIGIN,
          fetchImpl: async () => {
            throw failure;
          },
        }),
        (error: unknown) =>
          error instanceof CfeClientError && error.code === code,
      );
    }
  });

  it("rejects non-success statuses and invalid JSON", async () => {
    await assert.rejects(
      getBenefitTypeSuggestions({
        baseUrl: DEFAULT_CFE_STAGING_ORIGIN,
        fetchImpl: async () => response({}, 503),
      }),
      (error: unknown) =>
        error instanceof CfeClientError &&
        error.code === "http" &&
        error.status === 503,
    );

    await assert.rejects(
      getBenefitTypeSuggestions({
        baseUrl: DEFAULT_CFE_STAGING_ORIGIN,
        fetchImpl: async () =>
          new Response("{", {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
      }),
      (error: unknown) =>
        error instanceof CfeClientError && error.code === "invalid-response",
    );
  });

  it("rejects an invalid CFE origin", async () => {
    await assert.rejects(
      getBenefitTypeSuggestions({
        baseUrl: "https://cfe.example.test/path",
        fetchImpl: async () => response([]),
      }),
      (error: unknown) =>
        error instanceof CfeClientError && error.code === "configuration",
    );
  });
});
