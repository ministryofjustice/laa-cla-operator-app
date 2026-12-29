import type {
  CfeEmploymentDetail,
  CfeIrregularIncomePayment,
  CfeRegularTransaction,
  CfeRegularTransactionCategory,
  CfeSelfEmploymentDetail,
} from "#src/services/cfeControlledWorkPayloadTypes.js";
import {
  EMPLOYMENT_FREQUENCIES,
  REGULAR_TRANSACTION_FREQUENCIES,
  YES_ANSWER,
  addMoney,
  asDeduction,
  asRow,
  invalidAnswer,
  parseMoney,
  translateFrequency,
  type PayloadRow,
} from "#src/services/cfeControlledWorkPayloadValues.js";

const NO_BENEFITS_IN_KIND = 0;
const NO_AMOUNT = 0;
const INCOME_TYPES = new Set([
  "employment",
  "statutory_pay",
  "self_employment",
]);

/** Dynamic view of the active answers, used for the prefixed income and outgoings answer codes. */
export type AnswerLookup = Readonly<Record<string, unknown>>;

/** The CCQ field names for the client (`income_*`) and partner (`partner_income_*`) employment rows. */
export interface EmploymentRowFields {
  collection: string;
  type: string;
  frequency: string;
  gross: string;
  tax: string;
  nationalInsurance: string;
}

export const CLIENT_EMPLOYMENT_FIELDS: EmploymentRowFields = {
  collection: "incomes",
  type: "income_type",
  frequency: "income_frequency",
  gross: "gross_income",
  tax: "income_tax",
  nationalInsurance: "national_insurance",
};

export const PARTNER_EMPLOYMENT_FIELDS: EmploymentRowFields = {
  collection: "partner_incomes",
  type: "partner_income_type",
  frequency: "partner_income_frequency",
  gross: "partner_gross_income",
  tax: "partner_income_tax",
  nationalInsurance: "partner_national_insurance",
};

/** CCQ `CFE_INCOME_TRANSLATIONS`: CFE category to journey answer stem. */
const INCOME_CATEGORIES: ReadonlyArray<
  readonly [CfeRegularTransactionCategory, string]
> = [
  ["friends_or_family", "friends_or_family"],
  ["maintenance_in", "maintenance"],
  ["property_or_lodger", "property_or_lodger"],
  ["pension", "pension"],
];

/** CCQ `CFE_OUTGOINGS_TRANSLATIONS`: CFE category to journey answer stem. */
const OUTGOING_CATEGORIES: ReadonlyArray<
  readonly [CfeRegularTransactionCategory, string]
> = [
  ["child_care", "childcare_payments"],
  ["maintenance_out", "maintenance_payments"],
  ["legal_aid", "legal_aid_payments"],
];

export interface EmploymentSections {
  employment: CfeEmploymentDetail[];
  selfEmployment: CfeSelfEmploymentDetail[];
}

/**
 * Splits employment-income rows into CCQ's employment and self-employment records.
 * @param {readonly unknown[]} rows The active employment-income rows
 * @param {EmploymentRowFields} fields The client or partner row field names
 * @returns {EmploymentSections} Employment (including statutory pay) and self-employment records
 */
export function buildEmploymentSections(
  rows: readonly unknown[],
  fields: EmploymentRowFields,
): EmploymentSections {
  const sections: EmploymentSections = { employment: [], selfEmployment: [] };

  rows.forEach((value, index) => {
    const row = asRow(value, `${fields.collection}[${index}]`);
    /**
     * Names a field of the current row for error messages.
     * @param {string} name The field name
     * @returns {string} The qualified field name
     */
    const field = (name: string): string =>
      `${fields.collection}[${index}].${name}`;
    const { [fields.type]: type } = row;
    if (typeof type !== "string" || !INCOME_TYPES.has(type)) {
      invalidAnswer(field(fields.type));
    }

    const frequency = translateFrequency(
      EMPLOYMENT_FREQUENCIES,
      row[fields.frequency],
      field(fields.frequency),
    );
    const gross = parseMoney(row[fields.gross], field(fields.gross));
    const tax = asDeduction(parseMoney(row[fields.tax], field(fields.tax)));
    const nationalInsurance = asDeduction(
      parseMoney(
        row[fields.nationalInsurance],
        field(fields.nationalInsurance),
      ),
    );

    if (type === "self_employment") {
      sections.selfEmployment.push({
        income: {
          frequency,
          gross,
          tax,
          national_insurance: nationalInsurance,
        },
      });
      return;
    }
    sections.employment.push({
      income: {
        frequency,
        gross,
        benefits_in_kind: NO_BENEFITS_IN_KIND,
        tax,
        national_insurance: nationalInsurance,
        receiving_only_statutory_sick_or_maternity_pay:
          type === "statutory_pay",
      },
    });
  });

  return sections;
}

/**
 * Reads an amount whose `_relevant` answer is Yes, or zero when the source isn't relevant.
 * @param {AnswerLookup} answers The active answers
 * @param {string} stem The prefixed answer stem, for example `partner_pension`
 * @returns {number} The amount, or zero when not relevant
 */
function relevantAmount(answers: AnswerLookup, stem: string): number {
  if (answers[`${stem}_relevant`] !== YES_ANSWER) return NO_AMOUNT;
  const code = `${stem}_conditional_value`;
  return parseMoney(answers[code], code);
}

/**
 * Builds CCQ's irregular income payments: student finance (annual) and other income (monthly for controlled work).
 * @param {AnswerLookup} answers The active answers
 * @param {string} prefix `""` for the client or `"partner_"` for the partner
 * @returns {CfeIrregularIncomePayment[]} Positive payments only
 */
export function buildIrregularIncomePayments(
  answers: AnswerLookup,
  prefix: string,
): CfeIrregularIncomePayment[] {
  const payments: CfeIrregularIncomePayment[] = [];
  const studentFinance = relevantAmount(answers, `${prefix}student_finance`);
  if (studentFinance > NO_AMOUNT) {
    payments.push({
      income_type: "student_loan",
      frequency: "annual",
      amount: studentFinance,
    });
  }
  const other = relevantAmount(answers, `${prefix}other`);
  if (other > NO_AMOUNT) {
    payments.push({
      income_type: "unspecified_source",
      frequency: "monthly",
      amount: other,
    });
  }
  return payments;
}

/**
 * Builds regular transactions for relevant, positive answers in one category group.
 * @param {AnswerLookup} answers The active answers
 * @param {string} prefix `""` for the client or `"partner_"` for the partner
 * @param {"credit" | "debit"} operation Whether the group is income or outgoings
 * @returns {CfeRegularTransaction[]} The transactions, in CCQ's category order
 */
function categoryTransactions(
  answers: AnswerLookup,
  prefix: string,
  operation: "credit" | "debit",
): CfeRegularTransaction[] {
  const categories =
    operation === "credit" ? INCOME_CATEGORIES : OUTGOING_CATEGORIES;
  return categories.flatMap(([category, stem]) => {
    const amount = relevantAmount(answers, `${prefix}${stem}`);
    if (amount <= NO_AMOUNT) return [];
    const frequencyCode = `${prefix}${stem}_frequency`;
    const frequency = translateFrequency(
      REGULAR_TRANSACTION_FREQUENCIES,
      answers[frequencyCode],
      frequencyCode,
    );
    return [{ operation, category, frequency, amount }];
  });
}

/**
 * Builds the regular income credits from the other-income answers.
 * @param {AnswerLookup} answers The active answers
 * @param {string} prefix `""` for the client or `"partner_"` for the partner
 * @returns {CfeRegularTransaction[]} Positive regular income credits
 */
export function buildRegularIncome(
  answers: AnswerLookup,
  prefix: string,
): CfeRegularTransaction[] {
  return categoryTransactions(answers, prefix, "credit");
}

/**
 * Builds the outgoing debits from the outgoings answers.
 * @param {AnswerLookup} answers The active answers
 * @param {string} prefix `""` for the client or `"partner_"` for the partner
 * @returns {CfeRegularTransaction[]} Positive outgoing debits
 */
export function buildOutgoings(
  answers: AnswerLookup,
  prefix: string,
): CfeRegularTransaction[] {
  return categoryTransactions(answers, prefix, "debit");
}

/**
 * Builds benefit credits from benefit-details rows. CCQ does not filter these by amount.
 * @param {readonly unknown[]} rows The active benefit rows
 * @param {string} collection The collection name used in errors
 * @returns {CfeRegularTransaction[]} One credit per benefit
 */
export function buildBenefits(
  rows: readonly unknown[],
  collection: string,
): CfeRegularTransaction[] {
  return rows.map((value, index) => {
    const row: PayloadRow = asRow(value, `${collection}[${index}]`);
    /**
     * Names a field of the current row for error messages.
     * @param {string} name The field name
     * @returns {string} The qualified field name
     */
    const field = (name: string): string => `${collection}[${index}].${name}`;
    if (
      typeof row.benefit_type !== "string" ||
      row.benefit_type.trim() === ""
    ) {
      invalidAnswer(field("benefit_type"));
    }
    return {
      operation: "credit",
      category: "benefits",
      frequency: translateFrequency(
        REGULAR_TRANSACTION_FREQUENCIES,
        row.benefit_frequency,
        field("benefit_frequency"),
      ),
      amount: parseMoney(row.benefit_amount, field("benefit_amount")),
    };
  });
}

export type HousingCostsPage =
  "mortgage_or_loan" | "shared_ownership" | "housing_costs";

/**
 * Reads the housing payment and its frequency answer code for the applicable page.
 * @param {AnswerLookup} answers The active answers
 * @param {HousingCostsPage} page The applicable housing-cost page
 * @returns {{ amount: number; frequencyCode: string }} The amount and the code of its frequency answer
 */
function housingPaymentAnswers(
  answers: AnswerLookup,
  page: HousingCostsPage,
): { amount: number; frequencyCode: string } {
  if (page === "mortgage_or_loan") {
    return {
      amount: parseMoney(
        answers.housing_loan_payments,
        "housing_loan_payments",
      ),
      frequencyCode: "housing_payments_loan_frequency",
    };
  }
  if (page === "shared_ownership") {
    return {
      amount: addMoney(
        parseMoney(answers.rent, "rent"),
        parseMoney(
          answers.shared_ownership_mortgage,
          "shared_ownership_mortgage",
        ),
      ),
      frequencyCode: "combined_frequency",
    };
  }
  return {
    amount: parseMoney(answers.housing_payments, "housing_payments"),
    frequencyCode: "housing_payments_frequency",
  };
}

/**
 * Builds the client's single rent-or-mortgage debit for the housing page that applies.
 * @param {AnswerLookup} answers The active answers
 * @param {HousingCostsPage} page The applicable housing-cost page
 * @returns {CfeRegularTransaction[]} The debit, or none when the amount is zero
 */
export function buildHousingPayment(
  answers: AnswerLookup,
  page: HousingCostsPage,
): CfeRegularTransaction[] {
  const { amount, frequencyCode } = housingPaymentAnswers(answers, page);
  if (amount <= NO_AMOUNT) return [];

  const frequency = translateFrequency(
    REGULAR_TRANSACTION_FREQUENCIES,
    answers[frequencyCode],
    frequencyCode,
  );
  return [
    { operation: "debit", category: "rent_or_mortgage", frequency, amount },
  ];
}

/**
 * Builds the Housing Benefit credit for the housing-costs and shared-ownership pages. CCQ does not filter it by amount.
 * @param {AnswerLookup} answers The active answers
 * @param {HousingCostsPage} page The applicable housing-cost page
 * @returns {CfeRegularTransaction[]} The credit, or none when Housing Benefit is not received
 */
export function buildHousingBenefit(
  answers: AnswerLookup,
  page: HousingCostsPage,
): CfeRegularTransaction[] {
  if (
    page === "mortgage_or_loan" ||
    answers.housing_benefit_relevant !== YES_ANSWER
  ) {
    return [];
  }
  return [
    {
      operation: "credit",
      category: "housing_benefit",
      frequency: translateFrequency(
        REGULAR_TRANSACTION_FREQUENCIES,
        answers.housing_benefit_frequency,
        "housing_benefit_frequency",
      ),
      amount: parseMoney(
        answers.housing_benefit_value,
        "housing_benefit_value",
      ),
    },
  ];
}
