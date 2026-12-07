import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import { guidanceNotesApi } from "#src/services/api/index.js";
import { strict as assert } from "assert";
import { expect } from "chai";
import { create } from "middleware-axios";
import sinon from "sinon";

describe("guidanceNotesApiService", () => {
  let axiosMiddlewareStub: AxiosInstanceWrapper;
  let getStub: sinon.SinonStub;

  beforeEach(() => {
    axiosMiddlewareStub = create({});
    getStub = sinon.stub(axiosMiddlewareStub, "get");
  });

  afterEach(() => {
    sinon.restore();
  });

  describe("getGuidanceNoteByName", () => {
    it("requests the named note and returns its response body", async () => {
      const note = {
        name: "third_party",
        title: "Third party guidance",
        body: "<p>Guidance content</p>",
      };
      getStub.resolves({ data: note });

      const result = await guidanceNotesApi.getGuidanceNoteByName(
        axiosMiddlewareStub,
        note.name,
      );

      sinon.assert.calledOnceWithExactly(
        getStub,
        "/call_centre/api/v1/guidance/note/third_party/",
      );
      expect(result).to.deep.equal(note);
      expect(
        axiosMiddlewareStub.axiosInstance.defaults.headers.common.Accept,
      ).to.equal("application/json");
    });

    it("wraps request errors and preserves the original cause", async () => {
      const originalError = new Error("guidance API unavailable");
      getStub.rejects(originalError);

      await assert.rejects(
        () =>
          guidanceNotesApi.getGuidanceNoteByName(
            axiosMiddlewareStub,
            "third_party",
          ),
        (error: unknown) => {
          assert(error instanceof Error);
          assert.equal(
            error.message,
            "An unexpected error occurred. Please try again.",
          );
          assert.equal(error.cause, originalError);
          return true;
        },
      );
    });
  });
});
