import {
  ControlledWorkCfePayloadError,
  type CfeIncomeFrequency,
} from "#src/services/cfeControlledWorkPayloadTypes.js";

const MONEY_PATTERN =
  /^(?<sign>-?)(?<whole>\d+|\d{1,3}(?:,\d{3})+)?(?:\.(?<fraction>\d*))?$/u;
const PENCE_PER_POUND = 100;
const PENCE_DIGITS = 2;
const ROUNDING_DIGIT_INDEX = 2;
const ROUND_UP_FROM = 5;
const NO_PENCE = 0;
const ROUND_UP_PENNY = 1;
const MINIMUM_PERCENTAGE = 1;
const MAXIMUM_PERCENTAGE = 100;
const ZERO = 0;

export const YES_ANSWER = "yes";
export const NO_ANSWER = "no";

/** CCQ `CfeParamBuilders::Employment::FREQUENCY_TRANSLATIONS` for controlled-work options. */
export const EMPLOYMENT_FREQUENCIES: Readonly<
  Record<string, CfeIncomeFrequency>
> = {
  every_week: "weekly",
  every_two_weeks: "two_weekly",
  every_four_weeks: "four_weekly",
  monthly: "monthly",
  three_months: "three_monthly",
};

/** CCQ `CfeParamBuilders::RegularTransactions::CFE_FREQUENCIES`. */
export const REGULAR_TRANSACTION_FREQUENCIES: Readonly<
  Record<string, CfeIncomeFrequency>
> = {
  every_week: "weekly",
  every_two_weeks: "two_weekly",
  every_four_weeks: "four_weekly",
  monthly: "monthly",
  total: "three_monthly",
};

export type PayloadRow = Readonly<Record<string, unknown>>;

/**
 * Raises an invalid-answer error naming the field but never its value.
 * @param {string} field The answer or row field that failed validation
 * @returns {never} Always throws
 */
export function invalidAnswer(field: string): never {
  throw new ControlledWorkCfePayloadError(
    "invalid_answer",
    `Cannot build the CFE request: ${field} is missing or invalid`,
  );
}

/**
 * Converts a numeric value to the same string form a user would type, rejecting exponent notation.
 * @param {unknown} value The stored value
 * @returns {string | undefined} The trimmed text without a leading pound sign
 */
function moneyText(value: unknown): string | undefined {
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : undefined;
  }
  if (typeof value !== "string") {
    return undefined;
  }
  return value.trim().replace(/^£/u, "");
}

interface MoneyParts {
  readonly negative: boolean;
  readonly whole: string;
  readonly fraction: string;
}

/**
 * Splits a stored amount into its sign, whole pounds and fractional digits.
 * @param {unknown} value The stored amount
 * @returns {MoneyParts | undefined} The parts, or undefined when the value is not a recognised amount
 */
function moneyParts(value: unknown): MoneyParts | undefined {
  const groups = MONEY_PATTERN.exec(moneyText(value) ?? "")?.groups;
  if (groups === undefined) return undefined;
  const { sign = "", whole = "", fraction = "" } = groups;
  if (whole === "" && fraction === "") return undefined;
  return { negative: sign !== "", whole, fraction };
}

/**
 * Converts whole pounds and fractional digits to integer pence, rounding half-up on the third decimal digit.
 * @param {MoneyParts} parts The parsed amount
 * @returns {number} The amount in whole pence
 */
function toPence({ whole, fraction }: MoneyParts): number {
  const pounds = whole === "" ? NO_PENCE : Number(whole.replace(/,/gu, ""));
  const pence = Number(
    fraction.slice(ZERO, PENCE_DIGITS).padEnd(PENCE_DIGITS, "0"),
  );
  const roundingDigit =
    fraction.length > ROUNDING_DIGIT_INDEX
      ? Number(fraction.charAt(ROUNDING_DIGIT_INDEX))
      : NO_PENCE;
  const roundUp = roundingDigit >= ROUND_UP_FROM ? ROUND_UP_PENNY : NO_PENCE;
  return pounds * PENCE_PER_POUND + pence + roundUp;
}

/**
 * Parses a non-negative amount and rounds it half-up to pence, matching CCQ's `Gbp` attribute type.
 * Whole pence are calculated as integers so decimal precision is not lost to floating-point arithmetic.
 * @param {unknown} value The stored amount, optionally with a pound sign, thousands separators or no digits on one side of the point
 * @param {string} field The field name used in the error when the value is invalid
 * @returns {number} The amount in pounds
 */
export function parseMoney(value: unknown, field: string): number {
  const parts = moneyParts(value);
  if (parts === undefined) return invalidAnswer(field);
  const totalPence = toPence(parts);
  // The journey's patterns accept a minus sign, so "-0" is a valid zero; any other negative is not.
  if (
    !Number.isSafeInteger(totalPence) ||
    (parts.negative && totalPence !== NO_PENCE)
  ) {
    return invalidAnswer(field);
  }
  return totalPence / PENCE_PER_POUND;
}

/**
 * Adds two amounts already rounded to pence without introducing floating-point drift.
 * @param {number} first The first amount in pounds
 * @param {number} second The second amount in pounds
 * @returns {number} The sum in pounds
 */
export function addMoney(first: number, second: number): number {
  return (
    (Math.round(first * PENCE_PER_POUND) +
      Math.round(second * PENCE_PER_POUND)) /
    PENCE_PER_POUND
  );
}

/**
 * Expresses a deduction as the non-positive figure CFE expects, without producing negative zero.
 * @param {number} amount The non-negative deduction
 * @returns {number} The negated amount
 */
export function asDeduction(amount: number): number {
  return amount === ZERO ? ZERO : -amount;
}

/**
 * Parses a whole-number ownership percentage between 1 and 100.
 * @param {unknown} value The stored percentage
 * @param {string} field The field name used in the error when the value is invalid
 * @returns {number} The percentage
 */
export function parsePercentage(value: unknown, field: string): number {
  const text = moneyText(value) ?? "";
  if (!/^\d+$/u.test(text)) return invalidAnswer(field);
  const percentage = Number(text);
  if (percentage < MINIMUM_PERCENTAGE || percentage > MAXIMUM_PERCENTAGE) {
    return invalidAnswer(field);
  }
  return percentage;
}

/**
 * Translates a journey frequency option into a CFE frequency.
 * @param {Readonly<Record<string, CfeIncomeFrequency>>} translations The allowed options for this field
 * @param {unknown} value The stored frequency option
 * @param {string} field The field name used in the error when the value is invalid
 * @returns {CfeIncomeFrequency} The CFE frequency
 */
export function translateFrequency(
  translations: Readonly<Record<string, CfeIncomeFrequency>>,
  value: unknown,
  field: string,
): CfeIncomeFrequency {
  if (typeof value !== "string" || !Object.hasOwn(translations, value)) {
    return invalidAnswer(field);
  }
  return translations[value];
}

/**
 * Reads a stored yes/no flag, treating an absent value as No as CCQ's `|| false` does.
 * @param {unknown} value The stored flag
 * @param {string} field The field name used in the error when the value is invalid
 * @returns {boolean} True only for an explicit Yes
 */
export function parseOptionalYesNo(value: unknown, field: string): boolean {
  if (value === undefined || value === NO_ANSWER) return false;
  if (value === YES_ANSWER) return true;
  return invalidAnswer(field);
}

/**
 * Checks that a repeating-collection entry is a plain record.
 * @param {unknown} row The stored row
 * @param {string} field The collection name used in the error when the row is invalid
 * @returns {PayloadRow} The row
 */
export function asRow(row: unknown, field: string): PayloadRow {
  return isPayloadRow(row) ? row : invalidAnswer(field);
}

/**
 * Checks whether a stored value is a plain record.
 * @param {unknown} row The stored value
 * @returns {boolean} Whether the value is a record
 */
function isPayloadRow(row: unknown): row is PayloadRow {
  return typeof row === "object" && row !== null && !Array.isArray(row);
}
