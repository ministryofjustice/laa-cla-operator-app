import sinon from "sinon";
import { expect } from "chai";
import { EffectFunctionContext } from "@ministryofjustice/hmpps-forge/core/authoring";
import { InboundCallEffectsRegistry } from "#src/journeys/effects.js";
import type { Deps } from "#src/journeys/api.js";
import { AxiosInstanceWrapper } from "#node_modules/middleware-axios/dist/esm/index.js";

describe("SuggestProviders", () => {
  const apiResponse = {
    suitable_providers: [{ id: "2" }, { id: "1" }, { id: "3" }],
    suggested_provider: { id: "1" },
  };
  let suggestProvidersStub: sinon.SinonStub;
  let getDataStub: sinon.SinonStub;
  let contextData: Record<string, unknown>;
  let context: EffectFunctionContext;
  let loadSuggestedProviders: (context: EffectFunctionContext) => Promise<void>;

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

    suggestProvidersStub = sinon.stub().resolves(apiResponse);
    const deps = {
      caseApi: { suggestProviders: suggestProvidersStub },
    } as unknown as Deps;

    getDataStub = sinon.stub();
    const getStateStub = sinon.stub();
    contextData = {};
    getDataStub.withArgs("case").returns({ reference: "TX-00-11-22-33" });
    getStateStub.withArgs("authenticatedAxios").returns(axiosMiddlewareStub);

    context = {
      setData: (key: string, value: unknown) => {
        contextData[key] = value;
      },
      getData: getDataStub,
      getState: getStateStub,
    } as unknown as EffectFunctionContext;

    loadSuggestedProviders =
      InboundCallEffectsRegistry.build(deps).LoadSuggestedProviders.evaluate;
  });

  it("should suggest providers and set them on the context", async () => {
    // Act
    await loadSuggestedProviders(context);

    // Assert
    expect(suggestProvidersStub.firstCall.args[1]).to.equal("TX-00-11-22-33");
    expect(contextData["suggestedProviders"]).to.deep.equal(apiResponse);
    expect(contextData["referralProviders"]).to.deep.equal([
      { id: "1", prefix: "Yes", suggested: true },
      { id: "2", prefix: "No", suggested: false },
      { id: "3", prefix: "No", suggested: false },
    ]);
  });
  it("should set selected provider", async () => {
    // Arrange
    getDataStub.withArgs("case").returns({
      reference: "TX-00-11-22-33",
      provider: "3",
    });

    // Act
    await loadSuggestedProviders(context);

    // Assert
    expect(contextData["selectedProvider"]).to.deep.equal({ id: "3" });
    expect(contextData["suggestedProviders"]).to.deep.equal(apiResponse);
    expect(contextData["referralProviders"]).to.deep.equal([
      { id: "1", prefix: "Yes", suggested: true },
      { id: "2", prefix: "No", suggested: false },
      { id: "3", prefix: "No", suggested: false },
    ]);
  });
});
