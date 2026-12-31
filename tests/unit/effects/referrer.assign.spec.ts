import sinon from "sinon";
import { expect } from "chai";
import { EffectFunctionContext } from "@ministryofjustice/hmpps-forge/core/authoring";
import { InboundCallEffectsRegistry } from "#src/journeys/effects.js";
import type { Deps } from "#src/journeys/api.js";

describe("AssignProvider", () => {
  const apiResponse = {
    suitable_providers: [{ id: "2" }, { id: "1" }, { id: "3" }],
    suggested_provider: { id: "1" },
  };
  let assignProviderStub: sinon.SinonStub;
  let getDataStub: sinon.SinonStub;
  let getPostDataStub: sinon.SinonStub;
  let contextData: Record<string, unknown>;
  let context: EffectFunctionContext;
  let AssignProvider: (context: EffectFunctionContext) => Promise<void>;

  beforeEach(() => {
    const axiosMiddlewareStub = {
      axiosInstance: {
        defaults: { baseURL: "", headers: { common: {} } },
        interceptors: {
          request: { use: sinon.stub() },
          response: { use: sinon.stub() },
        },
        get: sinon.stub(),
        post: sinon.stub(),
        put: sinon.stub(),
        patch: sinon.stub(),
        delete: sinon.stub(),
      },
      get: sinon.stub(),
      post: sinon.stub(),
      put: sinon.stub(),
      patch: sinon.stub(),
      delete: sinon.stub(),
      request: sinon.stub(),
      head: sinon.stub(),
      options: sinon.stub(),
      use: sinon.stub(),
    };

    assignProviderStub = sinon.stub().resolves(apiResponse);
    const deps = {
      caseApi: { assignProvider: assignProviderStub },
    } as unknown as Deps;

    getDataStub = sinon.stub();
    getPostDataStub = sinon.stub();
    const getStateStub = sinon.stub();
    contextData = {};
    getDataStub.withArgs("case").returns({ reference: "TX-00-11-22-33" });
    getDataStub.withArgs("suggestedProviders").returns(apiResponse);
    getStateStub.withArgs("authenticatedAxios").returns(axiosMiddlewareStub);

    const session = { alerts: []};
    const getSessionStub = sinon.stub().returns(session);

    context = {
      setData: (key: string, value: unknown) => {
        contextData[key] = value;
      },
      getData: getDataStub,
      getPostData: getPostDataStub,
      getState: getStateStub,
      getSession: getSessionStub,
    } as unknown as EffectFunctionContext;

    AssignProvider =
      InboundCallEffectsRegistry.build(deps).AssignProvider.evaluate;
  });

  it("should assign suggested provider", async () => {
    // Arrange
    // The user has selected the suggested provider
    getPostDataStub.withArgs("selectedProvider").returns("1")
    getPostDataStub.withArgs("suggested_provider").returns("1")

    // Act
    await AssignProvider(context);

    // Assert
    expect(assignProviderStub.firstCall.args[1]).to.equal("TX-00-11-22-33");
    expect(assignProviderStub.firstCall.args[2]).to.deep.equal({
      providerId: "1",
      isManual: false,
      isSPOR: false,
      notes: "",
    });
  });

  it("should assign provider manually", async () => {
    // Arrange
    // The "3" provider was suggested but the usser manually selected the provider "1"
    getPostDataStub.withArgs("selectedProvider").returns("1")
    getPostDataStub.withArgs("suggested_provider").returns("3")

    // Act
    await AssignProvider(context);

    // Assert
    expect(assignProviderStub.firstCall.args[1]).to.equal("TX-00-11-22-33");
    expect(assignProviderStub.firstCall.args[2]).to.deep.equal({
      providerId: "1",
      isManual: true,
      isSPOR: false,
      notes: ""
    });
  });
});
