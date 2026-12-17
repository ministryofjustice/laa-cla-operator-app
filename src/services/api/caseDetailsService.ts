import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import { isAxiosError } from "axios";
import type {
  CaseDetails,
  GetAllCasesResponse,
  SearchCasesParams,
  SearchCasesResponse,
  saveAdaptationDetailsResponse,
  saveAdaptationDetailsParams,
  ThirdPartyDetails,
  EventCodesResponse,
  CaseLogResponse,
  SaveClientNotesParams,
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
    console.log("Loaded case ", response.data);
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

/**
 * Loads the event codes for a given event key.
 * @param {AxiosInstanceWrapper} axiosMiddleware - The Axios instance wrapper used to make the API call.
 * @param {string} eventKey - The event key for which to load event codes.
 * @returns {Promise<EventCodesResponse[]>} The list of event codes for the given event key.
 */
export async function loadEventCodes(
  axiosMiddleware: AxiosInstanceWrapper,
  eventKey: string,
): Promise<EventCodesResponse[]> {
  const configuredAxios = configureAxiosInstance(axiosMiddleware);
  const url = `/call_centre/api/v1/event/${eventKey}/`;

  const response = await configuredAxios.get<EventCodesResponse[]>(url);
  return response.data;
}

/**
 * Suspends a case with the given event code and notes.
 * @param {AxiosInstanceWrapper} axiosMiddleware - The Axios instance wrapper used to make the API call.
 * @param {string} caseId - The ID of the case to suspend.
 * @param {string} eventCode - The event code for the suspension.
 * @param {string} notes - Additional notes for the suspension.
 */
export async function suspendCase(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
  eventCode: string,
  notes: string,
): Promise<void> {
  const configuredAxios = configureAxiosInstance(axiosMiddleware);
  const url = `/call_centre/api/v1/case/${caseId}/suspend/`;
  try {
    await configuredAxios.post(url, { event_code: eventCode, notes });
  } catch (error) {
    let message = "Unknown error";
    if (error instanceof Error && isAxiosError<unknown>(error)) {
      const data = error.response?.data;
      if (
        typeof data === "object" &&
        data !== null &&
        "event_code" in data &&
        Array.isArray(data.event_code)
      ) {
        ({
          event_code: [message],
        } = data);
      }
    }
    throw new Error(message, { cause: error });
  }
}

/**
 * Load case event logs from the API for a specific case.
 * @param {AxiosInstanceWrapper} axiosMiddleware The Axios instance wrapper used to make the API call.
 * @param {string} caseId The ID of the case to fetch event logs for.
 * @returns {Promise<CaseLogResponse[]>} The response containing the case event logs.
 */
export async function loadCaseEventLogs(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
): Promise<CaseLogResponse[]> {
  return await handleApiCall(async () => {
    const configuredAxios = configureAxiosInstance(axiosMiddleware);
    const response = await configuredAxios.get<CaseLogResponse[]>(
      `/call_centre/api/v1/case/${caseId}/logs/`,
    );
    return response.data;
  }, "Error fetching case logs");
}

/**
 * Saves client notes against a call centre case by partially updating it.
 *
 * @param {AxiosInstanceWrapper} axiosMiddleware - The axios middleware wrapper used to configure the HTTP client.
 * @param {string} caseId - The unique identifier of the case to update.
 * @param {SaveClientNotesParams} body - The partial case payload (e.g. the client notes) to PATCH.
 * @returns {Promise<CaseDetails>} The updated case details returned by the API.
 */
export async function saveClientNotes(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
  body: SaveClientNotesParams,
): Promise<CaseDetails> {
  const configuredAxios = configureAxiosInstance(axiosMiddleware);
  const url = `/call_centre/api/v1/case/${caseId}/`;

  const response = await configuredAxios.patch<CaseDetails>(url, body);
  return response.data;
}
