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
 * Load the name of a diagnosis category.
 * @param {AxiosInstanceWrapper} axiosMiddleware - Authenticated API client.
 * @param {string} code - Category code.
 * @returns {Promise<string>} Category name.
 */
export async function loadDiagnosisCategoryName(
  axiosMiddleware: AxiosInstanceWrapper,
  code: string,
): Promise<string> {
  return await handleApiCall(async () => {
    const response = await configureAxiosInstance(axiosMiddleware).get<{
      name: string;
    }>(`/call_centre/api/v1/category/${encodeURIComponent(code)}/`);
    return response.data.name;
  }, "Error loading scope category");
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

/**
 * Delete the saved diagnosis before starting a new traversal.
 * @param {AxiosInstanceWrapper} axiosMiddleware - Authenticated API client.
 * @param {string} caseId - CLA case reference.
 * @returns {Promise<void>} Resolves when the diagnosis has been deleted.
 */
export async function deleteDiagnosis(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
): Promise<void> {
  await handleApiCall(async () => {
    await configureAxiosInstance(axiosMiddleware).delete(
      `/call_centre/api/v1/case/${encodeURIComponent(caseId)}/diagnosis/`,
    );
  }, "Error deleting scope diagnosis");
}

/**
 * Advance the saved diagnosis to a selected graph node.
 * @param {AxiosInstanceWrapper} axiosMiddleware - Authenticated API client.
 * @param {string} caseId - CLA case reference.
 * @param {string} choice - Selected graph node.
 * @returns {Promise<Diagnosis>} Updated diagnosis.
 */
export async function moveDiagnosisDown(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
  choice: string,
): Promise<Diagnosis> {
  return await handleApiCall(async () => {
    const response = await configureAxiosInstance(
      axiosMiddleware,
    ).post<Diagnosis>(
      `/call_centre/api/v1/case/${encodeURIComponent(caseId)}/diagnosis/move-down/`,
      { current_node_id: choice },
    );
    return response.data;
  }, "Error advancing scope diagnosis");
}

/**
 * Return the saved diagnosis to its preceding graph node.
 * @param {AxiosInstanceWrapper} axiosMiddleware - Authenticated API client.
 * @param {string} caseId - CLA case reference.
 * @returns {Promise<Diagnosis>} Updated diagnosis.
 */
export async function moveDiagnosisUp(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
): Promise<Diagnosis> {
  return await handleApiCall(async () => {
    const response = await configureAxiosInstance(
      axiosMiddleware,
    ).post<Diagnosis>(
      `/call_centre/api/v1/case/${encodeURIComponent(caseId)}/diagnosis/move-up/`,
      {},
    );
    return response.data;
  }, "Error moving back in scope diagnosis");
}

/**
 * Clear the proceedings-letter flag after deleting a diagnosis.
 * @param {AxiosInstanceWrapper} axiosMiddleware - Authenticated API client.
 * @param {string} caseId - CLA case reference.
 * @returns {Promise<void>} Resolves when the flag is cleared.
 */
export async function clearProceedingsLetter(
  axiosMiddleware: AxiosInstanceWrapper,
  caseId: string,
): Promise<void> {
  await handleApiCall(async () => {
    await configureAxiosInstance(axiosMiddleware).patch(
      `/call_centre/api/v1/case/${encodeURIComponent(caseId)}/eligibility_check/`,
      { has_passported_proceedings_letter: false },
    );
  }, "Error updating financial eligibility after deleting scope diagnosis");
}
