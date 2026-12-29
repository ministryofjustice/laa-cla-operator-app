import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import {
  saveAdaptationDetails,
  updateDiversityDetails,
} from "#src/services/api/index.js";
import { strict as assert, ok } from "assert";
import { expect } from "chai";
import sinon from "sinon";
import type { AdaptationDetailsResponse } from "#types/api-types.js";
import { DiversityData } from "#types/effect-types.js";

describe("diversityDataService", () => {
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

  it("Save diversity data", async () => {
    // Arrange
    const caseId = "TX-123-FR5";
    const data = {
      gender: "Male",
      ethnicity: "Asian",
      disability: "None",
      sexualOrientation: "Heterosexual",
      question: "gender",
    } as DiversityData;
    postStub.resolves({});

    // Act
    await updateDiversityDetails(axiosMiddlewareStub, caseId, data);

    // Assert
    expect(postStub.calledOnce).to.be.true;
    expect(postStub.firstCall.args[0]).to.equal(
      `/call_centre/api/v1/case/${encodeURIComponent(caseId)}/personal_details/set_diversity/`,
    );
    expect(postStub.firstCall.args[1]).to.deep.equal({
      gender: data.gender,
      ethnicity: data.ethnicity,
      disability: data.disability,
      case_reference: caseId,
      religion: "Client Not Asked",
      sexual_orientation: "Client Not Asked",
    });
  });
});
