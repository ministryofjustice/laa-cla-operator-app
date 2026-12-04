import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import type {
  GuidanceNoteResponse
} from "#types/api-types.js";
import { configureAxiosInstance, handleApiCall } from "./baseApiService.js";


/**
 * Retrieves a guidance note by name.
 *
 * @param {AxiosInstanceWrapper} axiosMiddleware The Axios instance wrapper.
 * @param {string} name The name of the guidance note.
 * @returns {Promise<GuidanceNoteResponse>} The guidance note.
 */
export async function getGuidanceNoteByName(
  axiosMiddleware: AxiosInstanceWrapper,
  name: string,
): Promise<GuidanceNoteResponse> {
  return await handleApiCall(async () => {
    const configuredAxios = configureAxiosInstance(axiosMiddleware);
    const response = await configuredAxios.get<GuidanceNoteResponse>(
      `/call_centre/api/v1/guidance/note/${name}/`,
    );
    return response.data;
  }, "Error fetching guidance note");
}
