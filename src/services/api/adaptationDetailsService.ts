import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import type {
  saveAdaptationDetailsParams,
  AdaptationDetailsResponse,
} from "#types/api-types.js";
import { configureAxiosInstance } from "./baseApiService.js";

/**
 * Creates or updates a client's adaptation details.
 *
 * @param {AxiosInstanceWrapper} axiosMiddleware The Axios instance wrapper used to make the API call.
 * @param {boolean} isUpdate Whether to create (POST) or update (PATCH) the adaptation details.
 * @param {string} caseId The ID of the case the adaptation details belong to.
 * @param {saveAdaptationDetailsParams} body The adaptation details payload to send.
 * @returns {Promise<AdaptationDetailsResponse>} The saved adaptation details.
 */
export async function saveAdaptationDetails(
  axiosMiddleware: AxiosInstanceWrapper,
  isUpdate: boolean,
  caseId: string,
  body: saveAdaptationDetailsParams,
): Promise<AdaptationDetailsResponse> {
  const configuredAxios = configureAxiosInstance(axiosMiddleware);
  const url = `/call_centre/api/v1/case/${caseId}/adaptation_details/`;

  const response = isUpdate
    ? await configuredAxios.patch<AdaptationDetailsResponse>(url, body)
    : await configuredAxios.post<AdaptationDetailsResponse>(url, body);

  return response.data;
}

/**
 * Loads a client's adaptation details for a case.
 * @param {AxiosInstanceWrapper} axiosMiddleware Axios instance wrapper
 * @param {string} caseId Case ID
 * @returns {Promise<AdaptationDetailsResponse>} Adaptation details
 */
export async function loadAdaptationDetails(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
): Promise<AdaptationDetailsResponse> {
  const configuredAxios = configureAxiosInstance(axiosMiddleware);
  const response = await configuredAxios.get<AdaptationDetailsResponse>(
    `/call_centre/api/v1/case/${caseId}/adaptation_details/`,
  );
  return response.data;
}
