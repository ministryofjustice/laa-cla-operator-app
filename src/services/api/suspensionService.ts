import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import { isAxiosError } from "axios";
import { configureAxiosInstance } from "./baseApiService.js";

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
