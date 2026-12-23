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
  createDiagnosis,
  clearProceedingsLetter,
  deleteDiagnosis,
  loadDiagnosis,
  loadDiagnosisCategoryName,
  moveDiagnosisDown,
  moveDiagnosisUp,
} from "#src/services/api/index.js";
import { strict as assert, ok } from "assert";
import { expect } from "chai";
import sinon from "sinon";
import type { AdaptationDetailsResponse, Diagnosis } from "#types/api-types.js";

const diagnosisResponse: Diagnosis = {
  reference: "diagnosis-1",
  current_node_id: "",
  nodes: null,
  choices: [
    {
      id: "n2",
      label: "<p>Debt and housing - loss of home</p>",
      help_text: "<p>This category covers Debt and home loss.</p>",
    },
    { id: "n73", label: "<p>Other housing matters</p>", help_text: null },
  ],
  state: "UNKNOWN",
  category: null,
  version_in_conflict: false,
};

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
  let deleteStub: sinon.SinonStub;
  let patchStub: sinon.SinonStub;

  beforeEach(() => {
    getStub = sinon.stub();
    postStub = sinon.stub();
    deleteStub = sinon.stub();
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
        delete: deleteStub,
      },
      get: getStub,
      post: postStub,
      put: sinon.stub(),
      patch: patchStub,
      delete: deleteStub,
      request: sinon.stub(),
      head: sinon.stub(),
      options: sinon.stub(),
      use: sinon.stub(),
    } as any;
  });

  afterEach(() => {
    sinon.restore();
  });

  describe("diagnosis API", () => {
    it("loads graph choice IDs, labels and guidance without changing their order", async () => {
      getStub.resolves({ data: diagnosisResponse });

      expect(
        await loadDiagnosis(axiosMiddlewareStub, "ED-0001-0002"),
      ).to.deep.equal(diagnosisResponse);
      sinon.assert.calledOnceWithExactly(
        getStub,
        "/call_centre/api/v1/case/ED-0001-0002/diagnosis/",
      );
    });

    it("creates an initial diagnosis with an empty body and an encoded case reference", async () => {
      postStub.resolves({ data: diagnosisResponse });
      expect(
        await createDiagnosis(axiosMiddlewareStub, "case /1"),
      ).to.deep.equal(diagnosisResponse);
      sinon.assert.calledOnceWithExactly(
        postStub,
        "/call_centre/api/v1/case/case%20%2F1/diagnosis/",
        {},
      );
    });

    it("deletes the existing diagnosis using an encoded case reference", async () => {
      deleteStub.resolves({ status: 204 });
      await deleteDiagnosis(axiosMiddlewareStub, "case /1");
      sinon.assert.calledOnceWithExactly(
        deleteStub,
        "/call_centre/api/v1/case/case%20%2F1/diagnosis/",
      );
    });

    it("loads the saved category name", async () => {
      getStub.resolves({ data: { name: "Debt" } });
      expect(
        await loadDiagnosisCategoryName(axiosMiddlewareStub, "debt"),
      ).to.equal("Debt");
      sinon.assert.calledOnceWithExactly(
        getStub,
        "/call_centre/api/v1/category/debt/",
      );
    });

    it("moves through the diagnosis using the selected node", async () => {
      postStub.resolves({ data: diagnosisResponse });
      await moveDiagnosisDown(axiosMiddlewareStub, "case /1", "n2");
      await moveDiagnosisUp(axiosMiddlewareStub, "case /1");
      sinon.assert.calledWithExactly(
        postStub.firstCall,
        "/call_centre/api/v1/case/case%20%2F1/diagnosis/move-down/",
        { current_node_id: "n2" },
      );
      sinon.assert.calledWithExactly(
        postStub.secondCall,
        "/call_centre/api/v1/case/case%20%2F1/diagnosis/move-up/",
        {},
      );
    });

    it("clears the proceedings-letter flag when restarting", async () => {
      patchStub.resolves({ data: {} });
      await clearProceedingsLetter(axiosMiddlewareStub, "case /1");
      sinon.assert.calledOnceWithExactly(
        patchStub,
        "/call_centre/api/v1/case/case%20%2F1/eligibility_check/",
        { has_passported_proceedings_letter: false },
      );
    });

    it("preserves a completed diagnosis with no choices", async () => {
      const completed: Diagnosis = {
        ...diagnosisResponse,
        nodes: [{ label: "<p>Diagnosis created by Specialist.</p>" }],
        current_node_id: "INSCOPE",
        state: "INSCOPE",
        category: "debt",
        choices: [],
      };
      getStub.resolves({ data: completed });
      expect(
        await loadDiagnosis(axiosMiddlewareStub, "ED-0001-0002"),
      ).to.deep.equal(completed);
    });

    for (const operation of [loadDiagnosis, createDiagnosis, deleteDiagnosis]) {
      it(`propagates backend failures from ${operation.name}`, async () => {
        getStub.rejects(new Error("Backend unavailable"));
        postStub.rejects(new Error("Backend unavailable"));
        deleteStub.rejects(new Error("Backend unavailable"));
        await assert.rejects(() =>
          operation(axiosMiddlewareStub, "ED-0001-0002"),
        );
      });
    }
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
});
