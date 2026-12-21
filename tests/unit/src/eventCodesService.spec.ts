import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import sinon from "sinon";
import { expect } from "chai";
import { loadEventCodes, suspendCase } from "#src/services/api/index.js";
import { fail, rejects } from "assert/strict";
import { AxiosError, AxiosHeaders } from "#node_modules/axios/index.js";

describe("eventCodesService", () => {
  // Declared ONCE, shared by every nested describe
  let axiosMiddlewareStub: AxiosInstanceWrapper;
  let getStub: sinon.SinonStub;
  let postStub: sinon.SinonStub;
  let patchStub: sinon.SinonStub;

  beforeEach(() => {
    getStub = sinon.stub();
    postStub = sinon.stub();
    patchStub = sinon.stub();

    axiosMiddlewareStub = {
      axiosInstance: {
        defaults: { baseURL: "", headers: { common: {} } },
        interceptors: {
          request: { use: sinon.stub() },
          response: { use: sinon.stub() },
        },
        get: getStub,
        post: postStub,
        put: sinon.stub(),
        patch: patchStub,
        delete: sinon.stub(),
      },
      get: getStub,
      post: postStub,
      put: sinon.stub(),
      patch: patchStub,
      delete: sinon.stub(),
      request: sinon.stub(),
      head: sinon.stub(),
      options: sinon.stub(),
      use: sinon.stub(),
    } as any;
  });

  afterEach(() => {
    sinon.restore();
  });

  it("should load event codes", async () => {
    // Arrange
    const mockResponse = [
      {
        code: "DUPL",
        description: "Duplicate",
      },
      {
        code: "MISC",
        description: "Miscellaneous",
        group: "misc",
      },
    ];
    getStub.resolves({ data: mockResponse });

    // Act
    const result = await loadEventCodes(axiosMiddlewareStub, "suspend_case");

    // Assert
    expect(getStub.calledOnce).to.be.true;
    expect(getStub.firstCall.args[0]).to.equal(
      `/call_centre/api/v1/event/suspend_case/`,
    );
    expect(result).to.deep.equal(mockResponse);
  });
  it("should suspend case", async () => {
    // Arrange
    const mockResponse = { success: true };
    postStub.resolves({ data: mockResponse });

    // Act
    await suspendCase(
      axiosMiddlewareStub,
      "CASE-REF-00-111",
      "DUPL",
      "This is a duplicate case",
    );

    // Assert
    expect(postStub.calledOnce).to.be.true;
    expect(postStub.firstCall.args[0]).to.equal(
      "/call_centre/api/v1/case/CASE-REF-00-111/suspend/",
    );
    expect(postStub.firstCall.args[1]).to.deep.equal({
      event_code: "DUPL",
      notes: "This is a duplicate case",
    });
  });

  it("should handle suspend case failure", async () => {
    // Arrange
    const message =
      "You can only use RDSP if the case is assigned to a specialist";
    const config = { headers: new AxiosHeaders() };

    const mockError = new AxiosError(
      "Failed to suspend case",
      "ERR_BAD_REQUEST",
      config,
      undefined,
      {
        data: { event_code: [message] },
        status: 400,
        statusText: "Bad Request",
        headers: {},
        config,
      },
    );
    postStub.rejects(mockError);

    // Act & Assert
    await rejects(
      suspendCase(
        axiosMiddlewareStub,
        "CASE-REF-00-111",
        "DUPL",
        "This is a duplicate case",
      ),
      { message },
    );
  });
});
