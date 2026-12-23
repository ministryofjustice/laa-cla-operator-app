import type { PersonalDetails } from "#types/api-types.js";
import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import { configureAxiosInstance, handleApiCall } from "./baseApiService.js";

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
): Promise<PersonalDetails> {
  return await handleApiCall(async () => {
    const configuredAxios = configureAxiosInstance(axiosMiddleware);
    const response = await configuredAxios.get<PersonalDetails>(
      `/call_centre/api/v1/case/${caseId}/personal_details/`,
    );
    console.log("Loaded personal details", response.data);
    return response.data;
  }, "Error loading personal details");
}

/**
 * Updates the personal details (address) for a case.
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
