import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import {
  createCase,
  getAllCases,
  savePersonalDetails,
  searchCases,
  loadCase,
  saveAdaptationDetails,
  loadPersonalDetails,
  getThirdpartyDetails,
  saveClientNotes,
} from "#src/services/api/index.js";
import { strict as assert } from "assert";
import { expect } from "chai";
import sinon from "sinon";

import type { saveAdaptationDetailsResponse } from "#types/api-types.js";

const mockResponse: saveAdaptationDetailsResponse = {
  bsl_webcam: true,
  minicom: false,
  text_relay: false,
  skype_webcam: false,
  language: "WELSH",
  notes: "some random notes",
  reference: "e8a50520439842f6be4cccd315103f47",
  callback_preference: false,
  no_adaptations_required: false,
};

describe("caseDetailsService", () => {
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

  describe("updateAdaptationDetails", () => {
    it("should update adaptation details for a case", async () => {
      // Arrange
      const caseId = "TX-123-FR5";
      const body = {
        language: "WELSH",
        bsl_webcam: true,
        text_relay: false,
        notes: "some random notes",
      };
      patchStub.resolves({ data: mockResponse });

      // Act
      const result = await saveAdaptationDetails(
        axiosMiddlewareStub,
        true,
        caseId,
        body,
      );

      // Assert
      expect(patchStub.calledOnce).to.be.true;
      expect(patchStub.firstCall.args[0]).to.equal(
        `/call_centre/api/v1/case/${encodeURIComponent(caseId)}/adaptation_details/`,
      );
      expect(patchStub.firstCall.args[1]).to.deep.equal(body);
      expect(result).to.deep.equal(mockResponse);
    });
  });

  describe("createAdaptationDetails", () => {
    it("should create new adaptation details for a case", async () => {
      // Arrange
      const caseId = "TX-123-FR5";
      const body = {
        language: "WELSH",
        bsl_webcam: true,
        text_relay: false,
        notes: "some random notes",
      };
      postStub.resolves({ data: mockResponse });

      // Act
      const result = await saveAdaptationDetails(
        axiosMiddlewareStub,
        false,
        caseId,
        body,
      );

      // Assert
      expect(postStub.calledOnce).to.be.true;
      expect(postStub.firstCall.args[0]).to.equal(
        `/call_centre/api/v1/case/${encodeURIComponent(caseId)}/adaptation_details/`,
      );
      expect(postStub.firstCall.args[1]).to.deep.equal(body);
      expect(result).to.deep.equal(mockResponse);
    });
  });

  describe("loadPersonalDetails", () => {
    it("should load personal details for a case", async () => {
      // Arrange
      const caseId = "TX-123-FR5";
      const mockResponse = {
        full_name: "Jane Doe",
        dob: "2001-05-12",
        mobile_phone: "07123456789",
        safe_to_contact: "SAFE",
        email: "jane@example.com",
        announce_call: true,
      };
      getStub.resolves({ data: mockResponse });

      // Act
      const result = await loadPersonalDetails(axiosMiddlewareStub, caseId);

      // Assert
      expect(getStub.calledOnce).to.be.true;
      expect(getStub.firstCall.args[0]).to.equal(
        `/call_centre/api/v1/case/${encodeURIComponent(caseId)}/personal_details/`,
      );
      expect(result).to.deep.equal(mockResponse);
    });
  });

  describe("savePersonalDetails", () => {
    it("should create personal details for a case", async () => {
      // Arrange
      const caseId = "TX-123-FR5";
      const body = { address: { line1: "123 Main St", city: "Anytown" } };
      postStub.resolves();

      // Act
      await savePersonalDetails(axiosMiddlewareStub, caseId, body);

      // Assert
      expect(postStub.calledOnce).to.be.true;
      expect(postStub.firstCall.args[0]).to.equal(
        `/call_centre/api/v1/case/${caseId}/personal_details/`,
      );
      expect(postStub.firstCall.args[1]).to.deep.equal(body);
    });

    it("should update personal details for a case", async () => {
      // Arrange
      const caseId = "TX-123-FR5";
      const body = { address: { line1: "123 Main St", city: "Anytown" } };
      patchStub.resolves();

      // Act
      await savePersonalDetails(
        axiosMiddlewareStub,
        caseId,
        body,
        "PDR-00-111-2222",
      );

      // Assert
      expect(patchStub.calledOnce).to.be.true;
      expect(patchStub.firstCall.args[0]).to.equal(
        `/call_centre/api/v1/case/${caseId}/personal_details/`,
      );
      expect(patchStub.firstCall.args[1]).to.deep.equal(body);
    });

    it("encodes the case id in the URL", async () => {
      // Arrange
      const caseId = "TX-123FR5";
      patchStub.resolves();

      // Act
      await savePersonalDetails(axiosMiddlewareStub, caseId, { address: {} });

      // Assert
      expect(postStub.firstCall.args[0]).to.equal(
        "/call_centre/api/v1/case/TX-123FR5/personal_details/",
      );
    });

    it("wraps update failures with a user-friendly message and preserves cause", async () => {
      // Arrange
      const originalError = new Error("update unavailable");
      postStub.rejects(originalError);

      // Act / Assert
      await assert.rejects(
        () =>
          savePersonalDetails(axiosMiddlewareStub, "case-id", {
            address: {},
          }),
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

  describe("getAllCases", () => {
    it("should fetch all cases", async () => {
      // Arrange
      const mockResponse = {
        data: {
          results: [
            {
              reference: "FA-3465-9114",
              created: "2022-03-29T18:13:50.596Z",
              modified: "2022-03-29T18:15:56.782Z",
              full_name: "Jo Smith",
              laa_reference: 3000003,
              eligibility_state: null,
              personal_details: "95e85bc7406c429e8fd655562406f6b2",
              requires_action_by: "1_provider_review",
              postcode: "OX2 0LD",
              rejected: false,
              date_of_birth: "2003-02-01",
              category: null,
              outcome_code: "MANALC",
              outcome_description: "Manually allocated to Specialist",
              case_count: 1,
              source: "PHONE",
              requires_action_at: null,
              callback_time_string: null,
              flagged_with_eod: false,
              is_urgent: false,
              organisation_name: null,
            },
          ],
          count: 1,
        },
      };
      getStub.resolves(mockResponse);

      // Act
      const result = await getAllCases(axiosMiddlewareStub);

      // Assert
      expect(result).to.deep.equal(mockResponse.data);
      expect(result.results).to.deep.equal(mockResponse.data.results);
    });

    it("wraps API failures with a user-friendly message and preserves cause", async () => {
      // Arrange
      const originalError = new Error("backend unavailable");
      getStub.rejects(originalError);

      // Act / Assert
      await assert.rejects(
        () => getAllCases(axiosMiddlewareStub),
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

  describe("searchCasesWithContactDetails", () => {
    it("should search cases with contact details", async () => {
      // Arrange
      const mockResponse = {
        data: {
          results: [
            {
              reference: "FA-3465-9114",
              created: "2022-03-29T18:13:50.596Z",
              modified: "2022-03-29T18:15:56.782Z",
              full_name: "Jo Smith",
              laa_reference: 3000003,
              eligibility_state: null,
              personal_details: "95e85bc7406c429e8fd655562406f6b2",
              requires_action_by: "1_provider_review",
              postcode: "OX2 0LD",
              rejected: false,
              date_of_birth: "2003-02-01",
              category: null,
              outcome_code: "MANALC",
              outcome_description: "Manually allocated to Specialist",
              case_count: 1,
              source: "PHONE",
              requires_action_at: null,
              callback_time_string: null,
              flagged_with_eod: false,
              is_urgent: false,
              organisation_name: null,
            },
          ],
          count: 1,
        },
      };

      getStub.resolves(mockResponse);

      // Act
      const result = await searchCases(axiosMiddlewareStub, {
        query: "Jo Smith",
      });

      // Assert
      expect(result).to.deep.equal(mockResponse.data);
      expect(result.count).to.equal(mockResponse.data.count);
      expect(result.results).to.deep.equal(mockResponse.data.results);
      expect(result.results[0].reference).to.equal(
        mockResponse.data.results[0].reference,
      );
    });

    it("load a case", async () => {
      // Arrange
      const mockResponse = {
        data: {
          reference: "FA-3465-9114",
          created: "2022-03-29T18:13:50.596Z",
          modified: "2022-03-29T18:15:56.782Z",
          full_name: "Jo Smith",
          laa_reference: 3000003,
          eligibility_state: null,
          personal_details: "95e85bc7406c429e8fd655562406f6b2",
          requires_action_by: "1_provider_review",
          postcode: "OX2 0LD",
          rejected: false,
          date_of_birth: "2003-02-01",
          category: null,
          outcome_code: "MANALC",
          outcome_description: "Manually allocated to Specialist",
          case_count: 1,
          source: "PHONE",
          requires_action_at: null,
          callback_time_string: null,
          flagged_with_eod: false,
          is_urgent: false,
          organisation_name: null,
        },
      };

      getStub.resolves(mockResponse);

      // Act
      const _case = await loadCase(axiosMiddlewareStub, "FA-3465-9114");

      // Assert
      expect(_case).to.deep.equal(mockResponse.data);
    });

    it("should return friendly API error message", async () => {
      // Arrange
      const originalError = new Error("Original error");
      getStub.rejects(originalError);

      // Act & Assert
      await assert.rejects(
        () => searchCases(axiosMiddlewareStub, { query: "Jo Smith" }),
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

  describe("createCase", () => {
    it("create a new case", async () => {
      // Arrange
      const mockResponse = {
        data: {
          reference: "CASE123",
          full_name: "",
          laa_reference: 3000003,
          eligibility_state: null,
          personal_details: "",
          requires_action_by: "",
          postcode: "",
          rejected: false,
          date_of_birth: "",
          category: null,
          outcome_code: "",
          outcome_description: "",
          case_count: 1,
          source: "PHONE",
          requires_action_at: null,
          callback_time_string: null,
          flagged_with_eod: false,
          is_urgent: false,
          organisation_name: null,
        },
      };

      postStub.resolves(mockResponse);

      // Act
      const result = await createCase(axiosMiddlewareStub);

      // Assert
      expect(result).to.deep.equal(mockResponse.data);
      expect(result.reference).to.equal(mockResponse.data.reference);
      expect(result.full_name).to.equal(mockResponse.data.full_name);
    });
  });

  it("should load third party details", async () => {
    // Arrange
    const mockResponse = {
      data: {
        reference: "2a9f6beb66324ebfb1025bb263c4660a",
        personal_details: {
          reference: "3dba59310a65418b9b69cd6c91b27cbd",
          title: "Mr",
          full_name: "Bob",
          postcode: "SW1H 9AJ",
          street: "102 Petty France",
          mobile_phone: "07000000000",
          home_phone: "",
          email: "",
          safe_to_contact: "SAFE",
          contact_for_research: null,
        },
        pass_phrase: "monkey",
        reason: "CHILD_PATIENT",
        personal_relationship: "OTHER",
        personal_relationship_note: "Neighbour",
        spoke_to: null,
        no_contact_reason: null,
        organisation_name: null,
      },
    };

    getStub.resolves(mockResponse);

    // Act
    const result = await getThirdpartyDetails(
      axiosMiddlewareStub,
      "FA-3465-9114",
    );

    // Assert
    expect(result).to.deep.equal(mockResponse.data);
    expect(result.reference).to.equal(mockResponse.data.reference);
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

      assert.equal(patch.calledOnce, true);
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
