import { strict as assert } from "assert";
import sinon from "sinon";
import { InboundCallEffectsImplementation } from "#src/journeys/effects.js";
import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import { PostcodeLookupService } from "#src/services/postcodeLookup.js";

describe("InboundCallEffectsImplementation.GetAllCases", () => {
  function makeAxiosWrapper(): AxiosInstanceWrapper {
    const get = sinon.stub();

    return {
      axiosInstance: {
        defaults: {
          headers: { common: {} },
        },
      },
      get,
      delete: sinon.stub(),
      head: sinon.stub(),
      options: sinon.stub(),
      post: sinon.stub(),
      put: sinon.stub(),
      patch: sinon.stub(),
      request: sinon.stub(),
      use: sinon.stub(),
    } as unknown as AxiosInstanceWrapper;
  }

  it("sets allCases data when context has authenticatedAxios wrapper", async () => {
    const axiosWrapper = makeAxiosWrapper();
    const expected = { count: 1, results: [{ reference: "FA-1" }] };
    const getAllCases = sinon.stub().resolves(expected);
    const savePersonalDetails = sinon.stub().resolves({});
    const loadCase = sinon.stub().resolves({ reference: "FA-1" });
    const loadPersonalDetails = sinon.stub().resolves({});
    const loadEventCodes = sinon.stub().resolves([]);
    const loadCaseEventLogs = sinon.stub().resolves([{ id: 1 }]);
    const searchCases = sinon
      .stub()
      .resolves({ count: 1, results: [{ reference: "FA-1" }] });
    const createCase = sinon.stub().resolves({ reference: "FA-1" });
    const saveAdaptationDetails = sinon.stub().resolves({});
    const getThirdpartyDetails = sinon.stub().resolves({});
    const saveClientNotes = sinon.stub().resolves({});
    const loadAdaptationDetails = sinon.stub().resolves({});

    const effect = InboundCallEffectsImplementation.GetAllCases({
      caseApi: {
        loadDiagnosis: sinon.stub(),
        loadDiagnosisCategoryName: sinon.stub(),
        createDiagnosis: sinon.stub(),
        deleteDiagnosis: sinon.stub(),
        moveDiagnosisDown: sinon.stub(),
        moveDiagnosisUp: sinon.stub(),
        clearProceedingsLetter: sinon.stub(),
        getAllCases,
        savePersonalDetails,
        searchCases,
        createCase: createCase,
        loadCase,
        loadPersonalDetails,
        saveAdaptationDetails,
        getThirdpartyDetails,
        loadEventCodes,
        suspendCase: sinon.stub(),
        loadCaseEventLogs,
        saveClientNotes,
        loadAdaptationDetails,
      },
      postCodeApi: new PostcodeLookupService(),
    });

    const setData = sinon.stub();
    const context = {
      getState: sinon
        .stub()
        .withArgs("authenticatedAxios")
        .returns(axiosWrapper),
      setData,
    };

    await effect(context as any);

    assert.equal(getAllCases.calledOnceWithExactly(axiosWrapper), true);
    assert.equal(setData.calledOnceWithExactly("allCases", expected), true);
  });

  it("throws when authenticatedAxios is missing or invalid", async () => {
    const effect = InboundCallEffectsImplementation.GetAllCases({
      caseApi: {
        loadDiagnosis: sinon.stub(),
        loadDiagnosisCategoryName: sinon.stub(),
        createDiagnosis: sinon.stub(),
        deleteDiagnosis: sinon.stub(),
        moveDiagnosisDown: sinon.stub(),
        moveDiagnosisUp: sinon.stub(),
        clearProceedingsLetter: sinon.stub(),
        getAllCases: sinon.stub(),
        savePersonalDetails: sinon.stub(),
        searchCases: sinon.stub(),
        createCase: sinon.stub(),
        loadCase: sinon.stub(),
        loadPersonalDetails: sinon.stub(),
        saveAdaptationDetails: sinon.stub(),
        getThirdpartyDetails: sinon.stub(),
        loadEventCodes: sinon.stub(),
        suspendCase: sinon.stub(),
        loadCaseEventLogs: sinon.stub(),
        saveClientNotes: sinon.stub(),
        loadAdaptationDetails: sinon.stub(),
      },
      postCodeApi: new PostcodeLookupService(),
    });

    const context = {
      getState: sinon.stub().withArgs("authenticatedAxios").returns(undefined),
      setData: sinon.stub(),
    };

    await assert.rejects(
      () => effect(context as any),
      (error: unknown) => {
        assert(error instanceof Error);
        assert.equal(
          error.message,
          "Axios middleware is not available in the context.",
        );
        return true;
      },
    );
  });
});

describe("InboundCallEffectsImplementation.saveClientDetails", () => {
  function makeAxiosWrapper(): AxiosInstanceWrapper {
    const get = sinon.stub();

    return {
      axiosInstance: {
        defaults: {
          headers: { common: {} },
        },
      },
      get,
      delete: sinon.stub(),
      head: sinon.stub(),
      options: sinon.stub(),
      post: sinon.stub(),
      put: sinon.stub(),
      patch: sinon.stub(),
      request: sinon.stub(),
      use: sinon.stub(),
    } as unknown as AxiosInstanceWrapper;
  }

  function makeDeps() {
    return {
      caseApi: {
        getAllCases: sinon.stub().resolves({}),
        savePersonalDetails: sinon.stub().resolves({}),
      },
    };
  }

  it("sets personalDetails data with SAFE when safeToCall is yes", async () => {
    const axiosWrapper = makeAxiosWrapper();
    const deps = makeDeps();
    const effect = InboundCallEffectsImplementation.saveClientDetails(
      deps as any,
    );

    const setData = sinon.stub();
    const getPostData = sinon.stub();
    getPostData.withArgs("fullName").returns("Jane Doe");
    getPostData.withArgs("dateOfBirth").returns("2001-05-12");
    getPostData.withArgs("phoneNumber").returns("07123456789");
    getPostData.withArgs("safeToCall").returns("SAFE");
    getPostData.withArgs("email").returns("jane@example.com");
    const getData = sinon.stub();
    getData.withArgs("case").returns({ reference: "ED-0001-0002" });

    const context = {
      getState: sinon
        .stub()
        .withArgs("authenticatedAxios")
        .returns(axiosWrapper),
      getPostData,
      setData,
      getData,
    };

    await effect(context as any);

    assert.equal(
      setData.calledOnceWithExactly("personalDetails", {
        full_name: "Jane Doe",
        dob: "2001-05-12",
        mobile_phone: "07123456789",
        safe_to_contact: "SAFE",
        email: "jane@example.com",
      }),
      true,
    );

    assert.equal(
      deps.caseApi.savePersonalDetails.calledOnceWithExactly(
        axiosWrapper,
        "ED-0001-0002",
        {
          full_name: "Jane Doe",
          dob: "2001-05-12",
          mobile_phone: "07123456789",
          safe_to_contact: "SAFE",
          email: "jane@example.com",
        },
        undefined,
      ),
      true,
    );
  });

  it("sets personalDetails data with DONT_CALL when safeToCall is not yes", async () => {
    const axiosWrapper = makeAxiosWrapper();
    const deps = makeDeps();
    const effect = InboundCallEffectsImplementation.saveClientDetails(
      deps as any,
    );

    const setData = sinon.stub();
    const getPostData = sinon.stub();
    getPostData.withArgs("fullName").returns("Jane Doe");
    getPostData.withArgs("dateOfBirth").returns("2001-05-12");
    getPostData.withArgs("phoneNumber").returns("07123456789");
    getPostData.withArgs("safeToCall").returns("DONT_CALL");
    getPostData.withArgs("email").returns("jane@example.com");

    const getData = sinon.stub();
    getData.withArgs("case").returns({ reference: "ED-0001-0002" });

    const context = {
      getState: sinon
        .stub()
        .withArgs("authenticatedAxios")
        .returns(axiosWrapper),
      getPostData,
      setData,
      getData,
    };

    await effect(context as any);

    assert.equal(
      setData.calledOnceWithExactly("personalDetails", {
        full_name: "Jane Doe",
        dob: "2001-05-12",
        mobile_phone: "07123456789",
        safe_to_contact: "DONT_CALL",
        email: "jane@example.com",
      }),
      true,
    );

    assert.equal(
      deps.caseApi.savePersonalDetails.calledOnceWithExactly(
        axiosWrapper,
        "ED-0001-0002",
        {
          full_name: "Jane Doe",
          dob: "2001-05-12",
          mobile_phone: "07123456789",
          safe_to_contact: "DONT_CALL",
          email: "jane@example.com",
        },
        undefined,
      ),
      true,
    );
  });

  it("throws when authenticatedAxios is missing or invalid", async () => {
    const effect = InboundCallEffectsImplementation.saveClientDetails(
      makeDeps() as any,
    );

    const getData = sinon.stub();
    getData.withArgs("case").returns({ reference: "ED-0001-0002" });

    const context = {
      getState: sinon.stub().withArgs("authenticatedAxios").returns(undefined),
      getPostData: sinon.stub(),
      setData: sinon.stub(),
      getData,
    };

    await assert.rejects(
      () => effect(context as any),
      (error: unknown) => {
        assert(error instanceof Error);
        assert.equal(
          error.message,
          "Axios middleware is not available in the context.",
        );
        return true;
      },
    );
  });
});
