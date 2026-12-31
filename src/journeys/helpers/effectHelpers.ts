import type { EffectFunctionContext } from "@ministryofjustice/hmpps-forge/core/authoring";
import type { AxiosInstanceWrapper } from "#types/axios-instance-wrapper.js";
import type {
  ProviderDetails,
  SearchCasesResponse,
  SuggestProvidersResponse,
} from "#types/api-types.js";
import { isAxiosInstanceWrapper } from "#src/helpers/axiosTypeGuards.js";
import { mapResultsToFormatDob } from "#src/helpers/dataTransformers.js";
import { ZERO } from "#src/constants.js";
import type { Session, SessionData } from "express-session";
import type { Alert } from "#types/alerts-types.js";

export const SEARCH_PAGE_SIZE = 10;
export const FIRST_PAGE = 1;
const DECIMAL_RADIX = 10;
export const SINGLE_STEP = 1;

/**
 * Normalises an answer value by trimming whitespace and converting non-string values to an empty string.
 * @param {unknown} value - The value to normalise.
 * @returns {string} The normalised string.
 */
function normaliseAnswerValue(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  return "";
}

/**
 * Returns the authenticated Axios wrapper from request state.
 * @param {EffectFunctionContext} context - Effect runtime context.
 * @returns {AxiosInstanceWrapper} The authenticated Axios wrapper.
 */
export function getAuthenticatedAxios(
  context: EffectFunctionContext,
): AxiosInstanceWrapper {
  const authenticatedAxiosState = context.getState("authenticatedAxios");

  if (!isAxiosInstanceWrapper(authenticatedAxiosState)) {
    throw new Error("Axios middleware is not available in the context.");
  }

  return authenticatedAxiosState;
}

/**
 * Parses the requested page number from the query string.
 * @param {EffectFunctionContext} context - Effect runtime context.
 * @returns {number} The parsed page number clamped to a minimum of 1.
 */
export function getPageNumberFromQuery(context: EffectFunctionContext): number {
  const rawPage = context.getQueryParam("page");
  const page = Number.parseInt(
    Array.isArray(rawPage) ? rawPage[ZERO] : (rawPage ?? String(FIRST_PAGE)),
    DECIMAL_RADIX,
  );

  return Math.max(FIRST_PAGE, Number.isNaN(page) ? FIRST_PAGE : page);
}

/**
 * Picks the first non-empty search answer to be used as the API search term.
 * @param {EffectFunctionContext} context - Effect runtime context.
 * @returns {string} The first non-empty search term, otherwise an empty string.
 */
export function getSearchParamFromAnswers(
  context: EffectFunctionContext,
): string {
  const fullName = context.getAnswer("fullName");
  const phone = context.getAnswer("phone");
  const dateOfBirth = context.getAnswer("dateOfBirth");
  const postcode = context.getAnswer("postcode");

  return [fullName, phone, postcode, dateOfBirth]
    .map((value) => normaliseAnswerValue(value))
    .filter((value) => value.length > ZERO)
    .join(" ");
}

/**
 * Stores paginated search data in the effect context.
 * @param {EffectFunctionContext} context - Effect runtime context.
 * @param {SearchCasesResponse} result - Search API response.
 * @param {number} requestedPage - Requested page number.
 * @returns {void}
 */
export function setPaginatedSearchData(
  context: EffectFunctionContext,
  result: SearchCasesResponse,
  requestedPage: number,
): void {
  const mapped = mapResultsToFormatDob(result);
  const totalPages = Math.max(
    FIRST_PAGE,
    Math.ceil(result.count / SEARCH_PAGE_SIZE),
  );
  const currentPage = Math.min(Math.max(FIRST_PAGE, requestedPage), totalPages);

  context.setData("searchResults", mapped);
  context.setData("searchCurrentPage", currentPage);
  context.setData("searchHasNext", currentPage < totalPages);
  context.setData("searchHasPrevious", currentPage > FIRST_PAGE);
  context.setData(
    "searchNextPage",
    Math.min(totalPages, currentPage + SINGLE_STEP),
  );
  context.setData(
    "searchPreviousPage",
    Math.max(FIRST_PAGE, currentPage - SINGLE_STEP),
  );
  context.setData("searchTotalPages", totalPages);
  context.setData("searchPages", Array(totalPages).fill(ZERO));
}

/**
 * Checks if a value has details.
 * @param {unknown} value - The value to check.
 * @returns {boolean} True if value has details.
 */
export function hasDetails(value: unknown): boolean {
  return typeof value === "string" && value !== "";
}

/**
 * Safely read an answer as a string array
 * @param {EffectFunctionContext} context - The forge context
 * @param {string} key - The answer key
 * @returns {string[]} The answer, or an empty array if it isn't a string array
 */
export function getStringArrayAnswer(
  context: EffectFunctionContext,
  key: string,
): string[] {
  const value: unknown = context.getAnswer(key);
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

/**
 * Safely read an answer as a string
 * @param {EffectFunctionContext} context - The forge context
 * @param {string} key - The answer key
 * @returns {string} The answer, or an empty string if it isn't a string
 */
export function getStringAnswer(
  context: EffectFunctionContext,
  key: string,
): string {
  const value: unknown = context.getAnswer(key);
  return typeof value === "string" ? value : "";
}

/**
 * Safely read post data as a string
 * @param {EffectFunctionContext} context - The forge context
 * @param {string} key - The post data key
 * @returns {string} The post data, or an empty string if it isn't a string
 */
export function getStringPostData(
  context: EffectFunctionContext,
  key: string,
): string {
  const value: unknown = context.getPostData(key);
  return typeof value === "string" ? value : "";
}

/**
 * Adds an alert to the session.
 * @param {EffectFunctionContext} context - The forge context
 * @param {Alert} alert - The alert to add
 * @returns {void} - Does not return a value
 */
export function addAlert(context: EffectFunctionContext, alert: Alert): void {
  //eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- getting session from context
  const session = context.getSession() as
    (Session & Partial<SessionData>) | undefined;

  //eslint-disable-next-line @typescript-eslint/strict-boolean-expressions -- Checking if session alerts is initialized
  if (!session?.alerts) {
    throw new Error("Session alerts are not initialized");
  }
  session.alerts.push(alert);
}

/**
 * Get the suggested provider details based on the post data or default suggested provider.
 *
 * @param {EffectFunctionContext} context - The forge context
 * @returns {ProviderDetails} The suggested provider details
 */
export function getSuggestedProvider(
  context: EffectFunctionContext,
): ProviderDetails | undefined {
  const postSuggestedProvider = getStringPostData(
    context,
    "suggested_provider",
  );
  if (postSuggestedProvider === "") {
    return context.getData<SuggestProvidersResponse>("suggestedProviders")
      .suggested_provider;
  }

  const suggetedProviders =
    context.getData<SuggestProvidersResponse>("suggestedProviders");

  const suggestedProviderDetails: ProviderDetails | undefined = [
    suggetedProviders.suggested_provider,
    ...suggetedProviders.suitable_providers,
  ].find((provider) => String(provider.id) === postSuggestedProvider);
  return suggestedProviderDetails;
}
