import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import {
  createCase,
  getAllCases,
  savePersonalDetails,
  searchCases,
  loadCase,
  saveAdaptationDetails,
  loadAdaptationDetails,
  loadPersonalDetails,
  getThirdpartyDetails,
  loadCaseEventLogs,
  saveClientNotes,
  getFinancialEligibility,
  updateFinancialEligibility,
} from "#src/services/api/index.js";
import { strict as assert, ok } from "assert";
import { expect } from "chai";
import sinon from "sinon";
import type { AdaptationDetailsResponse } from "#types/api-types.js";

const mockResponse: AdaptationDetailsResponse = {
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

  describe("loadAdaptationDetails", () => {
    it("should load adaptation details for a case", async () => {
      const caseId = "TX-123-FR5";
      getStub.resolves({ data: mockResponse });

      const result = await loadAdaptationDetails(axiosMiddlewareStub, caseId);

      expect(getStub.calledOnce).to.be.true;
      expect(getStub.firstCall.args[0]).to.equal(
        `/call_centre/api/v1/case/${caseId}/adaptation_details/`,
      );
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

  it("should load case event logs", async () => {
    // Arrange
    const mockResponse = {
      data: [
        {
          code: "EVENT123",
          created: "2024-06-01T12:00:00Z",
          created_by: "User1",
          description: "Event description",
          notes: "Event notes",
          type: "Event type",
        },
        {
          code: "EVENT124",
          created: "2024-06-02T12:00:00Z",
          created_by: "User2",
          description: "Another event description",
          notes: "Another event notes",
          type: "Event type",
        },
      ],
    };

    getStub.resolves(mockResponse);

    // Act
    const result = await loadCaseEventLogs(axiosMiddlewareStub, "FA-3465-9114");

    // Assert
    expect(result).to.deep.equal(mockResponse.data);
    ok(getStub.calledOnce);
  });

  describe("getFinancialEligibility", () => {
    const url = "/call_centre/api/v1/case/AB-1234-5678/eligibility_check/";

    it("returns the transformed eligibility check", async () => {
      getStub.resolves({
        data: { has_partner: true, is_you_under_18: false, category: "debt" },
      });

      const result = await getFinancialEligibility(
        axiosMiddlewareStub,
        "AB-1234-5678",
      );

      sinon.assert.calledOnceWithExactly(getStub, url);
      expect(result.status).to.equal("success");
      expect(result.data?.hasPartner).to.equal(true);
      expect(result.data?.isUnder17).to.equal(false);
      expect(result.data?.category).to.equal("debt");
    });

    it("returns null data when the case has no eligibility check yet (404)", async () => {
      getStub.rejects({ response: { status: 404 } });

      const result = await getFinancialEligibility(
        axiosMiddlewareStub,
        "AB-1234-5678",
      );

      expect(result).to.deep.equal({ data: null, status: "success" });
    });

    it("returns an error response for other failures", async () => {
      getStub.rejects({ response: { status: 500 } });

      const result = await getFinancialEligibility(
        axiosMiddlewareStub,
        "AB-1234-5678",
      );

      expect(result.status).to.equal("error");
      expect(result.data).to.equal(null);
      expect(result.message).to.be.a("string");
    });
  });

  describe("updateFinancialEligibility", () => {
    const url = "/call_centre/api/v1/case/AB-1234-5678/eligibility_check/";
    const payload = { has_partner: false } as never;

    it("PATCHes an existing eligibility check", async () => {
      patchStub.resolves({ data: { has_partner: false } });

      const result = await updateFinancialEligibility(
        axiosMiddlewareStub,
        "AB-1234-5678",
        payload,
      );

      sinon.assert.calledOnceWithExactly(patchStub, url, payload);
      sinon.assert.notCalled(postStub);
      expect(result.status).to.equal("success");
      expect(result.data?.hasPartner).to.equal(false);
    });

    it("POSTs to create the eligibility check when PATCH returns 404", async () => {
      patchStub.rejects({ response: { status: 404 } });
      postStub.resolves({ data: { has_partner: false } });

      const result = await updateFinancialEligibility(
        axiosMiddlewareStub,
        "AB-1234-5678",
        payload,
      );

      sinon.assert.calledOnceWithExactly(postStub, url, payload);
      expect(result.status).to.equal("success");
      expect(result.data?.hasPartner).to.equal(false);
    });

    it("returns an error response when PATCH fails for another reason", async () => {
      patchStub.rejects({ response: { status: 400 } });

      const result = await updateFinancialEligibility(
        axiosMiddlewareStub,
        "AB-1234-5678",
        payload,
      );

      sinon.assert.notCalled(postStub);
      expect(result.status).to.equal("error");
      expect(result.data).to.equal(null);
    });

    it("returns an error response when the create POST fails", async () => {
      patchStub.rejects({ response: { status: 404 } });
      postStub.rejects({ response: { status: 500 } });

      const result = await updateFinancialEligibility(
        axiosMiddlewareStub,
        "AB-1234-5678",
        payload,
      );

      expect(result.status).to.equal("error");
    });
  });
});
