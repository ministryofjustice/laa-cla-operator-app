/**
 * Base API Service Tests
 *
 * Tests for the BaseApiService class extracted from MCC patterns.
 * Verifies HTTP client configuration, logging, and error handling functionality.
 */

import { strict as assert } from "assert";
import sinon from "sinon";
import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import config from "#config.js";
import { handleApiCall } from "#src/services/api/baseApiService.js";
import { saveClientNotes } from "#src/services/api/index.js";

describe("baseApiService", () => {
  const apiConfig = config.api as { baseUrl: unknown };
  let originalBaseUrl: unknown;

  beforeEach(() => {
    originalBaseUrl = apiConfig.baseUrl;
  });

  afterEach(() => {
    apiConfig.baseUrl = originalBaseUrl;
  });

  describe("handleApiCall", () => {
    it("returns the API response when the call succeeds", async () => {
      const payload = { id: 1, status: "ok" };

      const result = await handleApiCall(async () => payload, "fetching data");

      assert.deepStrictEqual(result, payload);
    });

    it("wraps failures with a user-facing message and preserves cause", async () => {
      const originalError = new Error("backend down");

      await assert.rejects(
        () =>
          handleApiCall(
            async () => Promise.reject(originalError),
            "loading cases",
          ),
        (error: unknown) => {
          assert(error instanceof Error);
          assert.strictEqual(
            error.message,
            "An unexpected error occurred. Please try again.",
          );
          assert.strictEqual(error.cause, originalError);
          return true;
        },
      );
    });
  });

  describe("saveClientNotes", () => {
    function makeAxiosWrapper(patch: sinon.SinonStub): AxiosInstanceWrapper {
      return {
        axiosInstance: {
          defaults: {
            headers: { common: {} },
          },
          patch,
        },
        get: sinon.stub(),
        delete: sinon.stub(),
        head: sinon.stub(),
        options: sinon.stub(),
        post: sinon.stub(),
        put: sinon.stub(),
        patch,
        request: sinon.stub(),
        use: sinon.stub(),
      } as unknown as AxiosInstanceWrapper;
    }

    it("PATCHes the case endpoint with the body and returns response data", async () => {
      const updatedCase = {
        reference: "ED-0001-0002",
        client_notes: "Called back",
      };
      const patch = sinon.stub().resolves({ data: updatedCase });
      const axiosWrapper = makeAxiosWrapper(patch);
      const body = { client_notes: "Called back" };

      const result = await saveClientNotes(axiosWrapper, "ED-0001-0002", body);

      assert.equal(
        patch.calledOnceWithExactly(
          "/call_centre/api/v1/case/ED-0001-0002/",
          body,
        ),
        true,
      );
      assert.deepEqual(result, updatedCase);
    });

    it("builds the URL from the supplied caseId", async () => {
      const patch = sinon.stub().resolves({ data: {} });
      const axiosWrapper = makeAxiosWrapper(patch);

      await saveClientNotes(axiosWrapper, "FA-42", { client_notes: "x" });

      assert.equal(patch.firstCall.args[0], "/call_centre/api/v1/case/FA-42/");
    });

    it("passes a partial body through unchanged", async () => {
      const patch = sinon.stub().resolves({ data: {} });
      const axiosWrapper = makeAxiosWrapper(patch);
      const body = { client_notes: "note", extra: { nested: true } };

      await saveClientNotes(axiosWrapper, "FA-1", body);

      assert.strictEqual(patch.firstCall.args[1], body);
    });

    it("propagates errors from the PATCH request", async () => {
      const failure = new Error("Request failed with status code 500");
      const patch = sinon.stub().rejects(failure);
      const axiosWrapper = makeAxiosWrapper(patch);

      await assert.rejects(
        () => saveClientNotes(axiosWrapper, "FA-1", { client_notes: "x" }),
        (error: unknown) => {
          assert.strictEqual(error, failure);
          return true;
        },
      );
    });
  });
});
