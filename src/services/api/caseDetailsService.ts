import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import type {
  CaseDetails,
  GetAllCasesResponse,
  SearchCasesParams,
  SearchCasesResponse,
  saveAdaptationDetailsResponse,
  saveAdaptationDetailsParams,
  ThirdPartyDetails,
} from "#types/api-types.js";
import { configureAxiosInstance, handleApiCall } from "./baseApiService.js";

const DEFAULT_PAGE_SIZE = 10;
const DEFAULT_PAGE_NUMBER = 1;

/**
 * Retrieves all cases from the API.
 *
 * @param {AxiosInstanceWrapper} axiosMiddleware The Axios instance wrapper used to make the API call.
 * @returns {Promise<GetAllCasesResponse>} The response containing all cases.
 */
export async function getAllCases(
  axiosMiddleware: AxiosInstanceWrapper,
): Promise<GetAllCasesResponse> {
  return await handleApiCall(async () => {
    const configuredAxios = configureAxiosInstance(axiosMiddleware);
    const response = await configuredAxios.get<GetAllCasesResponse>(
      "/call_centre/api/v1/case/",
    );
    return response.data;
  }, "Error fetching all cases");
}

/**
 * Updates the personal details (address) for a case.
 *
 * @param {AxiosInstanceWrapper} axiosMiddleware The Axios instance wrapper used to make the API call.
 * @param {string} caseId The id of the case to update.
 * @returns {Promise<void>} Resolves when the personal details have been updated.
 */
export async function loadPersonalDetails(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
): Promise<Record<string, unknown>> {
  return await handleApiCall(async () => {
    const configuredAxios = configureAxiosInstance(axiosMiddleware);
    let data = {};
    try {
      const response = await configuredAxios.get<Record<string, unknown>>(
        `/call_centre/api/v1/case/${caseId}/personal_details/`,
      );
      //eslint-disable-next-line @typescript-eslint/prefer-destructuring -- We want to assign response.data to data directly without destructuring
      data = response.data;
    } catch (error) {}
    return data;
  }, "Error loading personal details");
}

/**
 * Retrieves a case from the API.
 * @param {AxiosInstanceWrapper} axiosMiddleware The Axios instance wrapper used to make the API call.
 * @param {string} caseId - The case id to load
 * @returns {Promise<GetAllCasesResponse>} The response containing all cases.
 */
export async function loadCase(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
): Promise<CaseDetails> {
  return await handleApiCall(async () => {
    const configuredAxios = configureAxiosInstance(axiosMiddleware);
    const response = await configuredAxios.get<CaseDetails>(
      `/call_centre/api/v1/case/${caseId}`,
    );
    console.log("Loaded case details: ", response.data);
    return response.data;
  }, "Error loading case");
}

/**
 * Get third party details for a case.
 * @param {AxiosInstanceWrapper} axiosMiddleware - Axios wrapper
 * @param {string} caseId - Case ID
 * @returns {Promise<ThirdPartyDetails>} Third party info
 */
export async function getThirdpartyDetails(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
): Promise<ThirdPartyDetails> {
  const configuredAxios = configureAxiosInstance(axiosMiddleware);
  const response = await configuredAxios.get<ThirdPartyDetails>(
    `/call_centre/api/v1/case/${caseId}/thirdparty_details/`,
  );
  return response.data;
}

/**
 * Updates the personal details (address) for a case.
 *
 * @param {AxiosInstanceWrapper} axiosMiddleware The Axios instance wrapper used to make the API call.
 * @param {string} caseId The id of the case to update.
 * @param {{ address: Record<string, unknown> }} body The personal details payload.
 * @param {Record<string, unknown>} body.address The address fields to save.
 * @param {string} personalDetailsReference - The reference for the personal details, if updating existing details.
 * @returns {Promise<void>} Resolves when the personal details have been updated.
 */
export async function savePersonalDetails(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
  body: Record<string, unknown>,
  personalDetailsReference?: string,
): Promise<void> {
  await handleApiCall(async () => {
    const configuredAxios = configureAxiosInstance(axiosMiddleware);
    //eslint-disable-next-line @typescript-eslint/strict-boolean-expressions -- Checking for truthy
    const method = personalDetailsReference
      ? configuredAxios.patch
      : configuredAxios.post;
    await method(`/call_centre/api/v1/case/${caseId}/personal_details/`, body);
  }, "Error updating personal details");
}

/**
 * Searches for cases matching the given query.
 *
 * @param {AxiosInstanceWrapper} axiosMiddleware The Axios instance wrapper used to make the API call.
 * @param {SearchCasesParams} params The search query and pagination parameters.
 * @returns {Promise<SearchCasesResponse>} The response containing the matching cases.
 */
export async function searchCases(
  axiosMiddleware: AxiosInstanceWrapper,
  params: SearchCasesParams,
): Promise<SearchCasesResponse> {
  return await handleApiCall(async () => {
    const configuredAxios = configureAxiosInstance(axiosMiddleware);
    const response = await configuredAxios.get<SearchCasesResponse>(
      `/call_centre/api/v1/case/?search=${encodeURIComponent(params.query)}&page_size=${params.pageSize ?? DEFAULT_PAGE_SIZE}&page=${params.pageNumber ?? DEFAULT_PAGE_NUMBER}`,
    );

    return response.data;
  }, "Error searching cases");
}

/**
 * Creates a new case.
 *
 * @param {AxiosInstanceWrapper} axiosMiddleware The Axios instance wrapper used to make the API call.
 * @returns {Promise<CaseDetails>} The response containing the created case.
 */
export async function createCase(
  axiosMiddleware: AxiosInstanceWrapper,
): Promise<CaseDetails> {
  return await handleApiCall(async () => {
    const configuredAxios = configureAxiosInstance(axiosMiddleware);
    const response = await configuredAxios.post<CaseDetails>(
      "/call_centre/api/v1/case/",
    );
    return response.data;
  }, "Error creating case");
}

/**
 * Creates or updates a client's adaptation details.
 *
 * @param {AxiosInstanceWrapper} axiosMiddleware The Axios instance wrapper used to make the API call.
 * @param {boolean} isUpdate Whether to create (POST) or update (PATCH) the adaptation details.
 * @param {string} caseId The ID of the case the adaptation details belong to.
 * @param {saveAdaptationDetailsParams} body The adaptation details payload to send.
 * @returns {Promise<saveAdaptationDetailsResponse>} The saved adaptation details.
 */
export async function saveAdaptationDetails(
  axiosMiddleware: AxiosInstanceWrapper,
  isUpdate: boolean,
  caseId: string,
  body: saveAdaptationDetailsParams,
): Promise<saveAdaptationDetailsResponse> {
  const configuredAxios = configureAxiosInstance(axiosMiddleware);
  const url = `/call_centre/api/v1/case/${caseId}/adaptation_details/`;

  const response = isUpdate
    ? await configuredAxios.patch<saveAdaptationDetailsResponse>(url, body)
    : await configuredAxios.post<saveAdaptationDetailsResponse>(url, body);

  return response.data;
}
