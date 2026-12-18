import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import type {
    CaseLogResponse,
  EventCodesResponse,
} from "#types/api-types.js";
import { configureAxiosInstance, handleApiCall } from "./baseApiService.js";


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