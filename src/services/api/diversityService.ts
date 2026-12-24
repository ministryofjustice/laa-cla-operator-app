import type { PersonalDetails } from "#types/api-types.js";
import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import type { DiversityData } from "#types/effect-types.js";
import { configureAxiosInstance, handleApiCall } from "./baseApiService.js";

/**
 * Updates the diversity details for a case.
 * @param {AxiosInstanceWrapper} axiosMiddleware The Axios instance wrapper used to make the API call.
 * @param {string} caseId The id of the case to update.
 * @param {DiversityData} body The diversity details payload.
 * @returns {Promise<void>} Resolves when the diversity details have been updated.
 */
export async function updateDiversityDetails(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
  body: DiversityData,
): Promise<void> {
  await handleApiCall(async () => {
    const configuredAxios = configureAxiosInstance(axiosMiddleware);
    const data = {
      gender: body.gender,
      ethnicity: body.ethnicity,
      disability: body.disability,
      case_reference: caseId,
      religion: "Client Not Asked",
      sexual_orientation: "Client Not Asked",
    };
    await configuredAxios.post(
      `/call_centre/api/v1/case/${caseId}/personal_details/set_diversity/`,
      data,
    );
  }, "Error updating diversity details");
}
