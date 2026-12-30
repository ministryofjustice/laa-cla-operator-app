import type { SuggestProvidersResponse } from "#types/api-types.js";
import type { AssignProviderParams } from "#types/effect-types.js";
import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import { configureAxiosInstance, handleApiCall } from "./baseApiService.js";

/**
 * Suggests providers to assign to a case
 *
 * @param {AxiosInstanceWrapper} axiosMiddleware - The Axios instance wrapper used to make the API call.
 * @param {string} caseId - The id of the case to suggest providers for.
 * @returns {Promise<SuggestProvidersResponse>} Resolves with the suggested providers response.
 */
export async function suggestProviders(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
): Promise<SuggestProvidersResponse> {
  return await handleApiCall(async () => {
    const configuredAxios = configureAxiosInstance(axiosMiddleware);
    const response = await configuredAxios.get<SuggestProvidersResponse>(
      `/call_centre/api/v1/case/${caseId}/assign_suggest/`,
    );
    console.log("response.data", response.data);
    return response.data;
  }, "Error suggesting providers");
}

/**
 * Assigns a provider to a case.
 *
 * @param {AxiosInstanceWrapper} axiosMiddleware - The Axios instance wrapper used to make the API call.
 * @param {string} caseId - The id of the case to assign the provider to.
 * @param {AssignProviderParams} params - The parameters for assigning the provider.
 * @returns {Promise<void>} Resolves when the provider has been assigned.
 */
export async function assignProvider(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
  params: AssignProviderParams,
): Promise<void> {
  await handleApiCall(async () => {
    const configuredAxios = configureAxiosInstance(axiosMiddleware);
    const data = {
      is_manual: params.isManual ?? false,
      is_manual_ref: false,
      is_spor: params.isSPOR ?? false,
      is_urgent: params.isUrgent ?? false,
      provider_id: params.providerId,
      notes: params.notes ?? "",
    };
    await configuredAxios.post(
      `/call_centre/api/v1/case/${caseId}/assign/`,
      data,
    );
  }, "Error assigning provider");
}
