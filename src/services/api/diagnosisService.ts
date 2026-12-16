import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import type { Diagnosis } from "#types/api-types.js";
import { configureAxiosInstance, handleApiCall } from "./baseApiService.js";

/**
 * Load the saved diagnosis for a case without changing its traversal.
 * @param {AxiosInstanceWrapper} axiosMiddleware - Authenticated API client.
 * @param {string} caseId - CLA case reference.
 * @returns {Promise<Diagnosis>} The case's saved diagnosis.
 */
export async function loadDiagnosis(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
): Promise<Diagnosis> {
  return await handleApiCall(async () => {
    const response = await configureAxiosInstance(
      axiosMiddleware,
    ).get<Diagnosis>(
      `/call_centre/api/v1/case/${encodeURIComponent(caseId)}/diagnosis/`,
    );
    return response.data;
  }, "Error loading scope diagnosis");
}

/**
 * Create an initial diagnosis, leaving the category unselected.
 * @param {AxiosInstanceWrapper} axiosMiddleware - Authenticated API client.
 * @param {string} caseId - CLA case reference.
 * @returns {Promise<Diagnosis>} The new diagnosis and initial graph choices.
 */
export async function createDiagnosis(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
): Promise<Diagnosis> {
  return await handleApiCall(async () => {
    const response = await configureAxiosInstance(
      axiosMiddleware,
    ).post<Diagnosis>(
      `/call_centre/api/v1/case/${encodeURIComponent(caseId)}/diagnosis/`,
      {},
    );
    return response.data;
  }, "Error creating scope diagnosis");
}
