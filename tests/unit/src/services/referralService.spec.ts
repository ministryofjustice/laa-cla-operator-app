import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import { suggestProviders, assignProvider } from "#src/services/api/index.js";
import { expect } from "chai";
import sinon from "sinon";

const MOCK_SUGGESTED_PROVIDERS_RESPONSE = {
  data: {
    suggested_provider: {
      id: "provider-123",
      name: "Provider Name",
    },
    suitable_providers: [
      {
        id: "provider-123",
        name: "Provider Name",
      },
      {
        id: "provider-456",
        name: "Another Provider",
      },
    ],
  },
};

describe("referralService", () => {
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

  it("suggest providers", async () => {
    // Arrange
    const caseId = "TX-123-FR5";
    getStub.resolves(MOCK_SUGGESTED_PROVIDERS_RESPONSE);

    // Act
    const providers = await suggestProviders(axiosMiddlewareStub, caseId);

    // Assert
    expect(getStub.calledOnce).to.be.true;
    expect(getStub.firstCall.args[0]).to.equal(
      `/call_centre/api/v1/case/${encodeURIComponent(caseId)}/assign_suggest/`,
    );
    expect(providers).to.deep.equal(MOCK_SUGGESTED_PROVIDERS_RESPONSE.data);
  });

  it("assign provider", async () => {
    // Arrange
    const caseId = "TX-123-FR5";
    const params = {
      isManual: true,
      providerId: "provider-123",
      notes: "Some notes",
    };

    postStub.resolves({});

    // Act
    await assignProvider(axiosMiddlewareStub, caseId, params);

    // Assert
    expect(postStub.calledOnce).to.be.true;
    expect(postStub.firstCall.args[0]).to.equal(
      `/call_centre/api/v1/case/${encodeURIComponent(caseId)}/assign/`,
    );
    expect(postStub.firstCall.args[1]).to.deep.equal({
      is_manual: params.isManual,
      is_manual_ref: false,
      is_spor: false,
      is_urgent: false,
      provider_id: params.providerId,
      notes: params.notes,
    });
  });
});
