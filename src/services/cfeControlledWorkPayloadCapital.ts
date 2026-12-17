import type {
  CfeCapitalItem,
  CfePartnerProperty,
  CfeProperty,
} from "#src/services/cfeControlledWorkPayloadTypes.js";
import type { AnswerLookup } from "#src/services/cfeControlledWorkPayloadIncome.js";
import {
  YES_ANSWER,
  asRow,
  parseMoney,
  parseOptionalYesNo,
  parsePercentage,
} from "#src/services/cfeControlledWorkPayloadValues.js";

const NO_AMOUNT = 0;
const NO_PERCENTAGE = 0;
const FIRST_ROW = 0;
const OWNED_WITH_MORTGAGE = "with_mortgage";
const SHARED_OWNERSHIP = "shared_ownership";

/** CCQ's placeholder main home when only additional properties are owned. */
export const EMPTY_MAIN_HOME: Readonly<CfeProperty> = Object.freeze({
  value: NO_AMOUNT,
  outstanding_mortgage: NO_AMOUNT,
  percentage_owned: NO_PERCENTAGE,
  subject_matter_of_dispute: false,
  shared_with_housing_assoc: false,
});

/**
 * Builds liquid capital from bank-account rows. Zero balances are valid answers but are not sent.
 * @param {readonly unknown[]} rows The active bank-account rows
 * @param {string} collection The collection name used in errors
 * @param {boolean} smodApplies Whether subject-matter-of-dispute applies (never for the partner)
 * @returns {CfeCapitalItem[]} Positive bank balances
 */
export function buildBankAccounts(
  rows: readonly unknown[],
  collection: string,
  smodApplies: boolean,
): CfeCapitalItem[] {
  return rows.flatMap((value, index) => {
    const row = asRow(value, `${collection}[${index}]`);
    const amount = parseMoney(row.amount, `${collection}[${index}].amount`);
    if (amount <= NO_AMOUNT) return [];
    const inDispute =
      smodApplies &&
      parseOptionalYesNo(
        row.account_in_dispute,
        `${collection}[${index}].account_in_dispute`,
      );
    return [
      {
        value: amount,
        description: "Liquid Asset" as const,
        subject_matter_of_dispute: inDispute,
      },
    ];
  });
}

/**
 * Builds non-liquid capital from the investments and valuables answers.
 * @param {AnswerLookup} answers The active answers
 * @param {string} prefix `""` for the client or `"partner_"` for the partner
 * @param {boolean} smodApplies Whether subject-matter-of-dispute applies (never for the partner)
 * @returns {CfeCapitalItem[]} Positive investments and valuables, in CCQ's order
 */
export function buildNonLiquidCapital(
  answers: AnswerLookup,
  prefix: string,
  smodApplies: boolean,
): CfeCapitalItem[] {
  return ["investments", "valuables"].flatMap((stem) => {
    const code = `${prefix}${stem}`;
    if (answers[`${code}_relevant`] !== YES_ANSWER) return [];
    const amount = parseMoney(answers[code], code);
    if (amount <= NO_AMOUNT) return [];
    const inDispute =
      smodApplies &&
      parseOptionalYesNo(answers[`${code}_in_dispute`], `${code}_in_dispute`);
    return [
      {
        value: amount,
        description: "Non Liquid Asset" as const,
        subject_matter_of_dispute: inDispute,
      },
    ];
  });
}

/**
 * Builds the main home from the property-entry answers.
 * @param {AnswerLookup} answers The active answers
 * @param {boolean} smodApplies Whether subject-matter-of-dispute applies
 * @returns {CfeProperty} The main home
 */
export function buildMainHome(
  answers: AnswerLookup,
  smodApplies: boolean,
): CfeProperty {
  const { "property-owned": ownership } = answers;
  const hasMortgage =
    ownership === OWNED_WITH_MORTGAGE || ownership === SHARED_OWNERSHIP;
  return {
    value: parseMoney(answers.house_value, "house_value"),
    outstanding_mortgage: hasMortgage
      ? parseMoney(answers.mortgage, "mortgage")
      : NO_AMOUNT,
    percentage_owned: parsePercentage(
      answers.percentage_owned,
      "percentage_owned",
    ),
    subject_matter_of_dispute:
      smodApplies &&
      parseOptionalYesNo(answers.house_in_dispute, "house_in_dispute"),
    shared_with_housing_assoc: ownership === SHARED_OWNERSHIP,
  };
}

/**
 * Builds additional properties. The first property's mortgage follows the ownership question;
 * later properties each answer their own inline mortgage question.
 * @param {readonly unknown[]} rows The active additional-property rows
 * @param {string} collection The collection name used in errors
 * @param {unknown} ownership The `additional-property-owned` (or partner equivalent) answer
 * @returns {Array<{ property: CfePartnerProperty; row: Readonly<Record<string, unknown>>; index: number }>} Each property without subject-matter-of-dispute flags, with its row and index
 */
function buildPropertyValues(
  rows: readonly unknown[],
  collection: string,
  ownership: unknown,
): Array<{
  property: CfePartnerProperty;
  row: Readonly<Record<string, unknown>>;
  index: number;
}> {
  return rows.map((value, index) => {
    const row = asRow(value, `${collection}[${index}]`);
    /**
     * Names a field of the current row for error messages.
     * @param {string} name The field name
     * @returns {string} The qualified field name
     */
    const field = (name: string): string => `${collection}[${index}].${name}`;
    const hasMortgage =
      index === FIRST_ROW
        ? ownership === OWNED_WITH_MORTGAGE
        : parseOptionalYesNo(
            row.inline_owned_with_mortgage,
            field("inline_owned_with_mortgage"),
          );
    return {
      property: {
        value: parseMoney(row.house_value, field("house_value")),
        outstanding_mortgage: hasMortgage
          ? parseMoney(row.mortgage, field("mortgage"))
          : NO_AMOUNT,
        percentage_owned: parsePercentage(
          row.percentage_owned,
          field("percentage_owned"),
        ),
        shared_with_housing_assoc: false,
      },
      row,
      index,
    };
  });
}

/**
 * Builds the client's additional properties, including subject-matter-of-dispute flags.
 * @param {readonly unknown[]} rows The active additional-property rows
 * @param {unknown} ownership The `additional-property-owned` answer
 * @param {boolean} smodApplies Whether subject-matter-of-dispute applies
 * @returns {CfeProperty[]} The properties
 */
export function buildAdditionalProperties(
  rows: readonly unknown[],
  ownership: unknown,
  smodApplies: boolean,
): CfeProperty[] {
  const collection = "additional_properties";
  return buildPropertyValues(rows, collection, ownership).map(
    ({ property, row, index }) => ({
      value: property.value,
      outstanding_mortgage: property.outstanding_mortgage,
      percentage_owned: property.percentage_owned,
      subject_matter_of_dispute:
        smodApplies &&
        parseOptionalYesNo(
          row.house_in_dispute,
          `${collection}[${index}].house_in_dispute`,
        ),
      shared_with_housing_assoc: property.shared_with_housing_assoc,
    }),
  );
}

/**
 * Builds the partner's additional properties. CCQ sends no subject-matter-of-dispute flag for these.
 * @param {readonly unknown[]} rows The active partner additional-property rows
 * @param {unknown} ownership The `partner-additional-property-owned` answer
 * @returns {CfePartnerProperty[]} The properties
 */
export function buildPartnerAdditionalProperties(
  rows: readonly unknown[],
  ownership: unknown,
): CfePartnerProperty[] {
  return buildPropertyValues(
    rows,
    "partner_additional_properties",
    ownership,
  ).map(({ property }) => property);
}
