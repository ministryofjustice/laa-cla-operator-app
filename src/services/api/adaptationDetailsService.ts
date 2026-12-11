import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import type {
  saveAdaptationDetailsParams,
  saveAdaptationDetailsResponse,
} from "#types/api-types.js";
import { configureAxiosInstance } from "./baseApiService.js";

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


export async function loadAdaptationDetails(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
) {
  const configuredAxios = configureAxiosInstance(axiosMiddleware);
  const response = await configuredAxios.get(`/call_centre/api/v1/case/${caseId}/adaptation_details/`);
  return response.data;
}