import { EVENT_CODES_GROUPS } from "#src/constants.js";
import type { Deps } from "#src/journeys/api.js";
import type {
  CaseDetails,
  EventCodesResponse,
  CaseLogResponse,
} from "#types/api-types.js";
import { TransformerRegistry } from "@ministryofjustice/hmpps-forge/core/authoring";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { formatLongFormDate } from "#src/scripts/helpers/dateFormatter.js";

export const transformers = new TransformerRegistry<Deps>();

export const Transformers = {
  /**
   * Converts a date of birth object into a JavaScript Date object.
   * @param {Record<string, number> | null} value - The date of birth object containing day, month, and year.
   * @returns {Date | null} - The corresponding Date object, or null if the input is null.
   */
  DobToDate: transformers.register(
    "DobToDate",
    (deps) =>
      (value: Record<string, number> | null): Date | null => {
        if (value === null) {
          return null;
        }
        const { day, month, year } = value;
        //eslint-disable-next-line @typescript-eslint/no-magic-numbers -- month is zero-indexed in JavaScript Date constructor
        const date = new Date(year, month - 1, day);
        return date;
      },
  ),
  /**
   * Converts a "safe to call" value into a human-readable "Yes" or "No".
   * @param {string} value - The input string indicating if it is safe to call.
   * @returns {string} - "Yes" if safe to call, otherwise a red badge indicating not safe to call.
   */
  SafeToCallText: transformers.register(
    "SafeToCallText",
    (deps) => (value: string) => {
      if (value.toLowerCase() === "safe") {
        return "Yes";
      }
      return '<span class="moj-badge moj-badge--red">not safe to call</span>';
    },
  ),

  /**
   * Parses a boolean value to yes and no, indicating if withheld numbers are accepted.
   * @param {boolean | null} value - The input boolean or null.
   * @returns {string | null} - "yes" if true, "no" if false, and null if the value is null.
   */
  WithheldNumbersAccepted: transformers.register(
    "WithheldNumbersAccepted",
    (deps) => (value: boolean | null) => {
      if (value === null) {
        return null;
      }
      return value ? "yes" : "no";
    },
  ),

  /**
   * Converts a boolean value indicating if withheld numbers are accepted into a yes or no with a red badge for no.
   * @param {boolean | null} value - The input boolean or null.
   * @returns {string} - "Yes" if true, and a red badge with "No" if false.
   */
  WithheldNumbersAcceptedText: transformers.register(
    "WithheldNumbersAcceptedText",
    (deps) => (value: boolean | null) => {
      if (value !== true) {
        return '<span class="moj-badge moj-badge--red">withheld numbers screened</span>';
      }
      return "Yes";
    },
  ),

  /**
   * Concatenates multiple Answer strings with a specified separator.
   * @param {string} value - The first string to concatenate.
   * @param {string} separator - The separator to use between strings.
   * @param {string[]} args - Additional strings to concatenate.
   * @returns {string} - The concatenated string.
   */
  Concat: transformers.register(
    "Concat",
    (deps) =>
      (value: string, separator: string, ...args: string[]) =>
        [value, ...args].join(separator),
  ),

  /**
   * Formats a phone number into the national format for the UK.
   * @param {string} value - The input phone number string.
   * @returns {string} - The formatted phone number, or the original value if it cannot be parsed.
   */
  PhoneNumber: transformers.register(
    "PhoneNumber",
    (deps) => (value: string) => {
      //eslint-disable-next-line @typescript-eslint/strict-boolean-expressions -- Allow falsy check for empty string
      if (!value) {
        return value;
      }
      const phone = parsePhoneNumberFromString(value, "GB");
      return phone?.formatNational() ?? value;
    },
  ),
  SuspendCaseItems: transformers.register(
    "SuspendCaseItems",
    () => (eventCodes: EventCodesResponse[], _case: CaseDetails) => {
      const groups = Object.entries(EVENT_CODES_GROUPS);

      for (const event of eventCodes) {
        if (!groups.some(([group]) => group === event.group)) {
          throw new Error(`Unknown suspend case group: ${event.group}`);
        }
      }

      return groups.flatMap(([group, label]) => {
        const options = eventCodes
          .filter((event) => {
            if (
              _case.provider === null &&
              ["RDSP", "SAME"].includes(event.code)
            ) {
              return false;
            }
            return event.group === group;
          })
          .filter((event) => event.group === group)
          .map((event) => ({
            value: event.code,
            text: event.anr_description,
          }));
        // eslint-disable-next-line @typescript-eslint/no-magic-numbers -- Checking if options array has more than 0 elements to determine if a divider should be added
        return options.length > 0 ? [{ divider: label }, ...options] : [];
      });
    },
  ),
  CaseSuspensionReason: transformers.register(
    "CaseSuspensionReason",
    (deps) => (currentCaseEventLog: CaseLogResponse) => {
      console.log(currentCaseEventLog);
      const reason = [
        `<p class="govuk-body">Reason selected: ${currentCaseEventLog.anr_description}</p>`,
      ];
      //eslint-disable-next-line @typescript-eslint/strict-boolean-expressions -- Checking if notes exist before adding them
      if (currentCaseEventLog.notes) {
        reason.push(
          `<p class="govuk-body">Notes: ${currentCaseEventLog.notes}</p>`,
        );
      }
      reason.push(
        `<p class="govuk-body case-suspension-date">${formatLongFormDate(currentCaseEventLog.created)}</p>`,
      );
      return reason.join("");
    },
  ),
  CaseSuspensionStatus: transformers.register(
    "CaseSuspensionStatus",
    (deps) => (currentCaseEventLog: CaseLogResponse) => {
      const eventGroup = currentCaseEventLog.group ?? "";
      return eventGroup.replaceAll("_", " ");
    },
  ),
  CaseLogCodeToLabel: transformers.register(
    "CaseLogCodeToLabel",
    (deps) => (log: CaseLogResponse) => {
      const mapping: Record<string, string> = {
        CASE_CREATED: "Client case created",
        DIAGNOSIS_CREATED: "Scoping",
        MT_CREATED: "Financial eligibility",
      };
      //eslint-disable-next-line @typescript-eslint/strict-boolean-expressions -- Allow fallback to log.description if mapping is not found
      return mapping[log.code] || (log.anr_description ?? log.description);
    },
  ),
};
