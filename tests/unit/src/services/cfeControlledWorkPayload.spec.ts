import { expect } from "chai";
import type { ControlledWorkAnswers } from "#packages/cfe-eligibility-journey/src/controlledWork/controlledWorkTypes.js";
import type { ControlledWorkActiveCollections } from "#packages/cfe-eligibility-journey/src/controlledWork/controlledWorkEffects.js";
import type { FinancialEligibilitySession } from "#packages/cfe-eligibility-journey/src/context.type.js";
import {
  CfeClient,
  type CfeAssessmentRequest,
  type CfeAssessmentResponse,
} from "#src/services/cfeClient.js";
import {
  buildControlledWorkCfeAssessment,
  buildControlledWorkCfeAssessmentFromSession,
  type ControlledWorkCfePayloadInput,
} from "#src/services/cfeControlledWorkPayload.js";
import {
  ControlledWorkCfePayloadError,
  type ControlledWorkCfeAssessmentRequest,
  type ControlledWorkCfePayloadErrorReason,
} from "#src/services/cfeControlledWorkPayloadTypes.js";
import {
  addMoney,
  parseMoney,
  parsePercentage,
  translateFrequency,
  EMPLOYMENT_FREQUENCIES,
} from "#src/services/cfeControlledWorkPayloadValues.js";

const NOW = new Date("2026-11-13T12:00:00.000Z");
const SUBMISSION_DATE = "2026-11-13";
const ADULT_DOB = "1980-05-17";
const MINOR_DOB = "2010-01-01";

const NO_OTHER_INCOME = {
  friends_or_family_relevant: "no",
  maintenance_relevant: "no",
  property_or_lodger_relevant: "no",
  pension_relevant: "no",
  student_finance_relevant: "no",
  other_relevant: "no",
  "other-income-completed": "yes",
} as const;

const NO_OUTGOINGS = {
  maintenance_payments_relevant: "no",
  legal_aid_payments_relevant: "no",
} as const;

const NO_PARTNER_OTHER_INCOME = {
  partner_friends_or_family_relevant: "no",
  partner_maintenance_relevant: "no",
  partner_property_or_lodger_relevant: "no",
  partner_pension_relevant: "no",
  partner_student_finance_relevant: "no",
  partner_other_relevant: "no",
  "partner-other-income-completed": "yes",
} as const;

const NO_ASSETS = {
  investments_relevant: "no",
  valuables_relevant: "no",
  "assets-completed": "yes",
} as const;

/** A complete adult, single, non-passported assessment with no income, outgoings, property or capital. */
const MINIMAL_MEANS: ControlledWorkAnswers = {
  "immigration-or-asylum": "no",
  partner: "no",
  passporting: "no",
  "child-dependants": "no",
  "adult-dependants": "no",
  "employment-status": "unemployed",
  "receives-benefits": "no",
  ...NO_OTHER_INCOME,
  ...NO_OUTGOINGS,
  "property-owned": "none",
  housing_payments: "0",
  housing_benefit_relevant: "no",
  "additional-property-owned": "none",
  ...NO_ASSETS,
} as ControlledWorkAnswers;

const MINIMAL_COLLECTIONS: ControlledWorkActiveCollections = {
  bank_accounts: [{ amount: "0" }],
};

/** CCQ's capital payload shape when nothing is owned. */
const NO_CAPITAL = { bank_accounts: [], non_liquid_capital: [] };
const NO_CASH_TRANSACTIONS = { income: [], outgoings: [] };
const COMPLETE_SECTIONS = {
  section_gross_income: "complete",
  section_disposable_income: "complete",
  section_capital: "complete",
} as const;

/** CCQ's `main_home` placeholder, sent when only additional properties are owned. */
const EMPTY_MAIN_HOME = {
  value: 0,
  outstanding_mortgage: 0,
  percentage_owned: 0,
  subject_matter_of_dispute: false,
  shared_with_housing_assoc: false,
};

function build(
  answers: ControlledWorkAnswers,
  collections: ControlledWorkActiveCollections = {},
  overrides: Partial<ControlledWorkCfePayloadInput> = {},
): ControlledWorkCfeAssessmentRequest {
  return buildControlledWorkCfeAssessment({
    answers,
    collections,
    clientDateOfBirth: ADULT_DOB,
    now: NOW,
    ...overrides,
  });
}

function expectRejected(
  action: () => unknown,
  reason: ControlledWorkCfePayloadErrorReason,
): void {
  expect(action)
    .to.throw(ControlledWorkCfePayloadError)
    .with.property("reason", reason);
}

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

describe("controlled-work CFE payload construction", () => {
  describe("an adult, single, non-passported client with every financial section", () => {
    const answers = {
      "immigration-or-asylum": "no",
      partner: "no",
      passporting: "no",
      "child-dependants": "yes",
      "child-dependants-count": "2",
      "adult-dependants": "yes",
      "adult-dependants-count": "1",
      "dependants-get-income": "yes",
      "employment-status": "in_work",
      "income-completed": "yes",
      "receives-benefits": "yes",
      "benefit-details-completed": "yes",
      friends_or_family_relevant: "yes",
      friends_or_family_conditional_value: "45",
      friends_or_family_frequency: "every_week",
      maintenance_relevant: "yes",
      maintenance_conditional_value: "56",
      maintenance_frequency: "every_two_weeks",
      property_or_lodger_relevant: "yes",
      property_or_lodger_conditional_value: "67",
      property_or_lodger_frequency: "every_four_weeks",
      pension_relevant: "yes",
      pension_conditional_value: "78",
      pension_frequency: "monthly",
      student_finance_relevant: "yes",
      student_finance_conditional_value: "1,200",
      other_relevant: "yes",
      other_conditional_value: "9",
      "other-income-completed": "yes",
      childcare_payments_relevant: "yes",
      childcare_payments_conditional_value: "23",
      childcare_payments_frequency: "every_two_weeks",
      maintenance_payments_relevant: "yes",
      maintenance_payments_conditional_value: "34",
      maintenance_payments_frequency: "monthly",
      legal_aid_payments_relevant: "no",
      "property-owned": "none",
      housing_payments: "120",
      housing_payments_frequency: "monthly",
      housing_benefit_relevant: "yes",
      housing_benefit_value: "119",
      housing_benefit_frequency: "monthly",
      "additional-property-owned": "outright",
      "additional-property-details-completed": "yes",
      investments_relevant: "yes",
      investments: "345",
      investments_in_dispute: "yes",
      valuables_relevant: "yes",
      valuables: "665",
      valuables_in_dispute: "no",
      "assets-completed": "yes",
    } as ControlledWorkAnswers;
    const collections: ControlledWorkActiveCollections = {
      dependant_incomes: [
        { amount: "1", frequency: "every_week" },
        { amount: "2", frequency: "every_two_weeks" },
      ],
      incomes: [
        {
          income_type: "employment",
          income_frequency: "monthly",
          gross_income: "2,500.00",
          income_tax: "250.50",
          national_insurance: "0",
        },
        {
          income_type: "statutory_pay",
          income_frequency: "every_week",
          gross_income: "100",
          income_tax: "0",
          national_insurance: "0",
        },
        {
          income_type: "self_employment",
          income_frequency: "three_months",
          gross_income: "3000",
          income_tax: "300",
          national_insurance: "120",
        },
      ],
      benefits: [
        {
          benefit_type: "Child Benefit",
          benefit_amount: "100",
          benefit_frequency: "every_two_weeks",
        },
      ],
      additional_properties: [
        {
          house_value: "100,000",
          percentage_owned: "100",
          house_in_dispute: "yes",
        },
        {
          house_value: "50000",
          inline_owned_with_mortgage: "yes",
          mortgage: "10000",
          percentage_owned: "50",
        },
      ],
      bank_accounts: [
        { amount: "553", account_in_dispute: "yes" },
        { amount: "0" },
      ],
    };

    it("builds CCQ's payload for the equivalent answers", () => {
      expect(build(answers, collections)).to.deep.equal({
        assessment: {
          submission_date: SUBMISSION_DATE,
          level_of_help: "controlled",
          controlled_legal_representation: false,
          ...COMPLETE_SECTIONS,
        },
        applicant: {
          date_of_birth: ADULT_DOB,
          receives_qualifying_benefit: false,
          receives_asylum_support: false,
        },
        proceeding_types: [
          { ccms_code: "SE003", client_involvement_type: "A" },
        ],
        dependants: [
          {
            date_of_birth: "2005-11-13",
            in_full_time_education: false,
            relationship: "adult_relative",
            assets_value: 0,
            income: { frequency: "weekly", amount: 1 },
          },
          {
            date_of_birth: "2009-11-13",
            in_full_time_education: true,
            relationship: "child_relative",
            assets_value: 0,
            income: { frequency: "two_weekly", amount: 2 },
          },
          {
            date_of_birth: "2015-11-13",
            in_full_time_education: true,
            relationship: "child_relative",
            assets_value: 0,
          },
        ],
        employment_details: [
          {
            income: {
              frequency: "monthly",
              gross: 2500,
              benefits_in_kind: 0,
              tax: -250.5,
              national_insurance: 0,
              receiving_only_statutory_sick_or_maternity_pay: false,
            },
          },
          {
            income: {
              frequency: "weekly",
              gross: 100,
              benefits_in_kind: 0,
              tax: 0,
              national_insurance: 0,
              receiving_only_statutory_sick_or_maternity_pay: true,
            },
          },
        ],
        self_employment_details: [
          {
            income: {
              frequency: "three_monthly",
              gross: 3000,
              tax: -300,
              national_insurance: -120,
            },
          },
        ],
        irregular_incomes: {
          payments: [
            { income_type: "student_loan", frequency: "annual", amount: 1200 },
            {
              income_type: "unspecified_source",
              frequency: "monthly",
              amount: 9,
            },
          ],
        },
        regular_transactions: [
          {
            operation: "credit",
            category: "friends_or_family",
            frequency: "weekly",
            amount: 45,
          },
          {
            operation: "credit",
            category: "maintenance_in",
            frequency: "two_weekly",
            amount: 56,
          },
          {
            operation: "credit",
            category: "property_or_lodger",
            frequency: "four_weekly",
            amount: 67,
          },
          {
            operation: "credit",
            category: "pension",
            frequency: "monthly",
            amount: 78,
          },
          {
            operation: "debit",
            category: "child_care",
            frequency: "two_weekly",
            amount: 23,
          },
          {
            operation: "debit",
            category: "maintenance_out",
            frequency: "monthly",
            amount: 34,
          },
          {
            operation: "debit",
            category: "rent_or_mortgage",
            frequency: "monthly",
            amount: 120,
          },
          {
            operation: "credit",
            category: "benefits",
            frequency: "two_weekly",
            amount: 100,
          },
          {
            operation: "credit",
            category: "housing_benefit",
            frequency: "monthly",
            amount: 119,
          },
        ],
        properties: {
          main_home: EMPTY_MAIN_HOME,
          additional_properties: [
            {
              value: 100000,
              outstanding_mortgage: 0,
              percentage_owned: 100,
              subject_matter_of_dispute: true,
              shared_with_housing_assoc: false,
            },
            {
              value: 50000,
              outstanding_mortgage: 10000,
              percentage_owned: 50,
              subject_matter_of_dispute: false,
              shared_with_housing_assoc: false,
            },
          ],
        },
        capitals: {
          bank_accounts: [
            {
              value: 553,
              description: "Liquid Asset",
              subject_matter_of_dispute: true,
            },
          ],
          non_liquid_capital: [
            {
              value: 345,
              description: "Non Liquid Asset",
              subject_matter_of_dispute: true,
            },
            {
              value: 665,
              description: "Non Liquid Asset",
              subject_matter_of_dispute: false,
            },
          ],
        },
        cash_transactions: NO_CASH_TRANSACTIONS,
      });
    });

    it("sends zero deductions as positive zero rather than -0", () => {
      const [, statutoryPay] =
        build(answers, collections).employment_details ?? [];
      expect(Object.is(statutoryPay?.income.tax, 0)).to.equal(true);
      expect(Object.is(statutoryPay?.income.national_insurance, 0)).to.equal(
        true,
      );
    });

    it("does not modify the saved answers or rows", () => {
      const frozenAnswers = deepFreeze(structuredClone(answers));
      const frozenCollections = deepFreeze(structuredClone(collections));
      expect(() => build(frozenAnswers, frozenCollections)).to.not.throw();
      expect(frozenAnswers).to.deep.equal(answers);
      expect(frozenCollections).to.deep.equal(collections);
    });

    it("returns a fresh payload on each call", () => {
      const first = build(answers, collections);
      first.properties?.additional_properties?.push(EMPTY_MAIN_HOME);
      expect(
        build(answers, collections).properties?.additional_properties,
      ).to.have.length(2);
      expect(build(answers, collections).properties?.main_home).to.not.equal(
        first.properties?.main_home,
      );
    });

    it("rejects dependant income rows that do not belong to a dependant", () => {
      const extraRows = [
        ...(collections.dependant_incomes ?? []),
        { amount: "1", frequency: "monthly" },
        { amount: "1", frequency: "monthly" },
      ];
      expectRejected(
        () => build(answers, { ...collections, dependant_incomes: extraRows }),
        "invalid_answer",
      );
    });

    it("rejects an applicable repeating step with no saved rows", () => {
      expectRejected(
        () => build(answers, { ...collections, incomes: [] }),
        "incomplete_answers",
      );
      expectRejected(
        () => build(answers, { ...collections, bank_accounts: undefined }),
        "incomplete_answers",
      );
    });

    it("rejects malformed or negative row values", () => {
      const [employment] = collections.incomes ?? [];
      expectRejected(
        () =>
          build(answers, {
            ...collections,
            incomes: [{ ...(employment as object), gross_income: "lots" }],
          }),
        "invalid_answer",
      );
      expectRejected(
        () =>
          build(answers, {
            ...collections,
            incomes: [{ ...(employment as object), income_tax: "-1" }],
          }),
        "invalid_answer",
      );
      expectRejected(
        () =>
          build(answers, {
            ...collections,
            incomes: [{ ...(employment as object), income_type: "lottery" }],
          }),
        "invalid_answer",
      );
      expectRejected(
        () => build(answers, { ...collections, benefits: ["Child Benefit"] }),
        "invalid_answer",
      );
      expectRejected(
        () =>
          build(answers, {
            ...collections,
            benefits: [
              {
                benefit_type: "",
                benefit_amount: "1",
                benefit_frequency: "monthly",
              },
            ],
          }),
        "invalid_answer",
      );
    });
  });

  describe("housing", () => {
    it("sends a mortgage payment and ignores stale Housing Benefit answers", () => {
      const payload = build(
        {
          ...MINIMAL_MEANS,
          "property-owned": "with_mortgage",
          housing_payments: undefined,
          housing_loan_payments: "700",
          housing_payments_loan_frequency: "monthly",
          housing_benefit_relevant: "yes",
          housing_benefit_value: "50",
          housing_benefit_frequency: "monthly",
          house_value: "250000",
          mortgage: "100000",
          percentage_owned: "100",
          house_in_dispute: "no",
        } as ControlledWorkAnswers,
        MINIMAL_COLLECTIONS,
      );
      expect(payload.regular_transactions).to.deep.equal([
        {
          operation: "debit",
          category: "rent_or_mortgage",
          frequency: "monthly",
          amount: 700,
        },
      ]);
      expect(payload.properties).to.deep.equal({
        main_home: {
          value: 250000,
          outstanding_mortgage: 100000,
          percentage_owned: 100,
          subject_matter_of_dispute: false,
          shared_with_housing_assoc: false,
        },
      });
    });

    it("combines shared-ownership rent and mortgage to the penny, translating a three-month total", () => {
      const payload = build(
        {
          ...MINIMAL_MEANS,
          "property-owned": "shared_ownership",
          "property-landlord": "yes",
          housing_payments: undefined,
          rent: "0.1",
          shared_ownership_mortgage: "0.2",
          combined_frequency: "total",
          housing_benefit_relevant: "yes",
          housing_benefit_value: "10",
          housing_benefit_frequency: "every_week",
          house_value: "200,234",
          mortgage: "123,234",
          percentage_owned: "50",
          house_in_dispute: "no",
        } as ControlledWorkAnswers,
        MINIMAL_COLLECTIONS,
      );
      expect(payload.regular_transactions).to.deep.equal([
        {
          operation: "debit",
          category: "rent_or_mortgage",
          frequency: "three_monthly",
          amount: 0.3,
        },
        {
          operation: "credit",
          category: "housing_benefit",
          frequency: "weekly",
          amount: 10,
        },
      ]);
      expect(payload.properties?.main_home).to.deep.equal({
        value: 200234,
        outstanding_mortgage: 123234,
        percentage_owned: 50,
        subject_matter_of_dispute: false,
        shared_with_housing_assoc: true,
      });
    });

    it("omits a zero rent payment but keeps CCQ's unfiltered Housing Benefit credit", () => {
      const payload = build(
        {
          ...MINIMAL_MEANS,
          housing_benefit_relevant: "yes",
          housing_benefit_value: "40",
          housing_benefit_frequency: "monthly",
        },
        MINIMAL_COLLECTIONS,
      );
      expect(payload.regular_transactions).to.deep.equal([
        {
          operation: "credit",
          category: "housing_benefit",
          frequency: "monthly",
          amount: 40,
        },
      ]);
    });

    it("sends an empty transaction list, as CCQ does, when the housing page applies but nothing is paid", () => {
      const payload = build(MINIMAL_MEANS, MINIMAL_COLLECTIONS);
      expect(payload.regular_transactions).to.deep.equal([]);
      expect(payload).to.not.have.property("properties");
      expect(payload.capitals).to.deep.equal(NO_CAPITAL);
    });

    it("sends a main home owned outright with no mortgage, even if a stale mortgage answer remains", () => {
      const payload = build(
        {
          ...MINIMAL_MEANS,
          "property-owned": "outright",
          housing_payments: undefined,
          housing_benefit_relevant: undefined,
          house_value: "100000",
          mortgage: "5000",
          percentage_owned: "100",
          house_in_dispute: "yes",
        } as ControlledWorkAnswers,
        MINIMAL_COLLECTIONS,
      );
      expect(payload.properties).to.deep.equal({
        main_home: {
          value: 100000,
          outstanding_mortgage: 0,
          percentage_owned: 100,
          subject_matter_of_dispute: true,
          shared_with_housing_assoc: false,
        },
      });
      expect(payload).to.not.have.property("regular_transactions", undefined);
    });
  });

  describe("partner", () => {
    it("builds CCQ's nested partner section with full partner financials", () => {
      const payload = build(
        {
          ...MINIMAL_MEANS,
          partner: "yes",
          "partner-over-60": "yes",
          "partner-employment-status": "in_work",
          "partner-income-completed": "yes",
          "partner-receives-benefits": "yes",
          "partner-benefit-details-completed": "yes",
          ...NO_PARTNER_OTHER_INCOME,
          partner_friends_or_family_relevant: "yes",
          partner_friends_or_family_conditional_value: "100",
          partner_friends_or_family_frequency: "every_week",
          partner_student_finance_relevant: "yes",
          partner_student_finance_conditional_value: "1000",
          partner_maintenance_payments_relevant: "yes",
          partner_maintenance_payments_conditional_value: "34",
          partner_maintenance_payments_frequency: "monthly",
          partner_legal_aid_payments_relevant: "no",
          "partner-additional-property-owned": "with_mortgage",
          "partner-additional-property-details-completed": "yes",
          partner_investments_relevant: "yes",
          partner_investments: "250",
          partner_valuables_relevant: "no",
          "partner-assets-completed": "yes",
        } as ControlledWorkAnswers,
        {
          ...MINIMAL_COLLECTIONS,
          partner_incomes: [
            {
              partner_income_type: "employment",
              partner_income_frequency: "monthly",
              partner_gross_income: "500",
              partner_income_tax: "50",
              partner_national_insurance: "20",
            },
            {
              partner_income_type: "self_employment",
              partner_income_frequency: "every_four_weeks",
              partner_gross_income: "400",
              partner_income_tax: "0",
              partner_national_insurance: "0",
            },
          ],
          partner_benefits: [
            {
              benefit_type: "Child benefit",
              benefit_amount: "45",
              benefit_frequency: "every_week",
            },
          ],
          partner_additional_properties: [
            {
              house_value: "100000",
              mortgage: "50000",
              percentage_owned: "100",
              house_in_dispute: "yes",
            },
          ],
          partner_bank_accounts: [
            { amount: "1000", account_in_dispute: "yes" },
          ],
        },
      );
      expect(payload.partner).to.deep.equal({
        partner: { date_of_birth: "1956-11-13" },
        irregular_incomes: [
          { income_type: "student_loan", frequency: "annual", amount: 1000 },
        ],
        employment_details: [
          {
            income: {
              frequency: "monthly",
              gross: 500,
              benefits_in_kind: 0,
              tax: -50,
              national_insurance: -20,
              receiving_only_statutory_sick_or_maternity_pay: false,
            },
          },
        ],
        self_employment_details: [
          {
            income: {
              frequency: "four_weekly",
              gross: 400,
              tax: 0,
              national_insurance: 0,
            },
          },
        ],
        regular_transactions: [
          {
            operation: "credit",
            category: "friends_or_family",
            frequency: "weekly",
            amount: 100,
          },
          {
            operation: "debit",
            category: "maintenance_out",
            frequency: "monthly",
            amount: 34,
          },
          {
            operation: "credit",
            category: "benefits",
            frequency: "weekly",
            amount: 45,
          },
        ],
        additional_properties: [
          {
            value: 100000,
            outstanding_mortgage: 50000,
            percentage_owned: 100,
            shared_with_housing_assoc: false,
          },
        ],
        dependants: [],
        vehicles: [],
        capitals: {
          bank_accounts: [
            {
              value: 1000,
              description: "Liquid Asset",
              subject_matter_of_dispute: false,
            },
          ],
          non_liquid_capital: [
            {
              value: 250,
              description: "Non Liquid Asset",
              subject_matter_of_dispute: false,
            },
          ],
        },
      });
      expect(payload.properties).to.equal(undefined);
    });

    it("builds CCQ's passported payload: qualifying benefit, property and capital but no income sections", () => {
      const payload = build(
        {
          "immigration-or-asylum": "no",
          partner: "yes",
          passporting: "yes",
          "partner-over-60": "no",
          "property-owned": "outright",
          house_value: "150000",
          percentage_owned: "50",
          house_in_dispute: "yes",
          "additional-property-owned": "none",
          "partner-additional-property-owned": "none",
          ...NO_ASSETS,
          partner_investments_relevant: "no",
          partner_valuables_relevant: "no",
          "partner-assets-completed": "yes",
          // Stale answers from before passporting changed to Yes.
          "employment-status": "in_work",
          "income-completed": "yes",
          ...NO_OTHER_INCOME,
          friends_or_family_relevant: "yes",
          friends_or_family_conditional_value: "45",
          friends_or_family_frequency: "every_week",
        } as ControlledWorkAnswers,
        {
          bank_accounts: [{ amount: "0.005" }],
          partner_bank_accounts: [{ amount: "0" }],
          incomes: [
            {
              income_type: "employment",
              income_frequency: "monthly",
              gross_income: "1",
              income_tax: "0",
              national_insurance: "0",
            },
          ],
        },
      );
      expect(payload).to.deep.equal({
        assessment: {
          submission_date: SUBMISSION_DATE,
          level_of_help: "controlled",
          controlled_legal_representation: false,
          ...COMPLETE_SECTIONS,
        },
        applicant: {
          date_of_birth: ADULT_DOB,
          receives_qualifying_benefit: true,
          receives_asylum_support: false,
        },
        proceeding_types: [
          { ccms_code: "SE003", client_involvement_type: "A" },
        ],
        properties: {
          main_home: {
            value: 150000,
            outstanding_mortgage: 0,
            percentage_owned: 50,
            subject_matter_of_dispute: true,
            shared_with_housing_assoc: false,
          },
        },
        capitals: {
          bank_accounts: [
            {
              value: 0.01,
              description: "Liquid Asset",
              subject_matter_of_dispute: false,
            },
          ],
          non_liquid_capital: [],
        },
        cash_transactions: NO_CASH_TRANSACTIONS,
        partner: {
          partner: { date_of_birth: "1976-11-13" },
          irregular_incomes: [],
          employment_details: [],
          self_employment_details: [],
          regular_transactions: [],
          additional_properties: [],
          dependants: [],
          vehicles: [],
          capitals: NO_CAPITAL,
        },
      });
    });
  });

  describe("immigration and asylum matters", () => {
    it("sends only the case details for an asylum-supported client, ignoring stale financial answers", () => {
      const payload = build(
        {
          ...MINIMAL_MEANS,
          "immigration-or-asylum": "yes",
          "immigration-or-asylum-type": "asylum",
          "asylum-support": "yes",
          passporting: "yes",
        } as ControlledWorkAnswers,
        {
          bank_accounts: [{ amount: "5000" }],
          incomes: [{ income_type: "employment" }],
        },
      );
      expect(payload).to.deep.equal({
        assessment: {
          submission_date: SUBMISSION_DATE,
          level_of_help: "controlled",
          controlled_legal_representation: false,
          ...COMPLETE_SECTIONS,
        },
        applicant: {
          date_of_birth: ADULT_DOB,
          receives_qualifying_benefit: false,
          receives_asylum_support: true,
        },
        proceeding_types: [
          { ccms_code: "IA031", client_involvement_type: "A" },
        ],
        capitals: NO_CAPITAL,
        cash_transactions: NO_CASH_TRANSACTIONS,
      });
    });

    it("maps immigration CLR to IM030 and does not send dispute flags outside SMOD matters", () => {
      const payload = build(
        {
          ...MINIMAL_MEANS,
          "immigration-or-asylum": "yes",
          "immigration-or-asylum-type": "immigration_clr",
          "asylum-support": "no",
          "property-owned": "outright",
          housing_payments: undefined,
          housing_benefit_relevant: undefined,
          house_value: "100000",
          percentage_owned: "100",
          house_in_dispute: "yes",
          investments_relevant: "yes",
          investments: "10",
          investments_in_dispute: "yes",
        } as ControlledWorkAnswers,
        { bank_accounts: [{ amount: "123", account_in_dispute: "yes" }] },
      );
      expect(payload.proceeding_types).to.deep.equal([
        { ccms_code: "IM030", client_involvement_type: "A" },
      ]);
      expect(payload.properties?.main_home.subject_matter_of_dispute).to.equal(
        false,
      );
      expect(payload.capitals.bank_accounts).to.deep.equal([
        {
          value: 123,
          description: "Liquid Asset",
          subject_matter_of_dispute: false,
        },
      ]);
      expect(payload.capitals.non_liquid_capital).to.deep.equal([
        {
          value: 10,
          description: "Non Liquid Asset",
          subject_matter_of_dispute: false,
        },
      ]);
    });

    it("maps immigration legal help to the asylum proceeding type, as CCQ does", () => {
      const payload = build(
        {
          ...MINIMAL_MEANS,
          "immigration-or-asylum": "yes",
          "immigration-or-asylum-type": "immigration_legal_help",
          "asylum-support": "no",
        } as ControlledWorkAnswers,
        MINIMAL_COLLECTIONS,
      );
      expect(payload.proceeding_types).to.deep.equal([
        { ccms_code: "IA031", client_involvement_type: "A" },
      ]);
    });
  });

  describe("under-18 clients", () => {
    const minor = (
      answers: ControlledWorkAnswers,
      collections: ControlledWorkActiveCollections = {},
    ) => build(answers, collections, { clientDateOfBirth: MINOR_DOB });

    it("uses the other proceeding placeholder for an exempt under-18 non-immigration matter", () => {
      expect(
        minor({
          "immigration-or-asylum": "no",
          "controlled-legal-representation": "yes",
        }),
      ).to.deep.equal({
        assessment: {
          submission_date: SUBMISSION_DATE,
          level_of_help: "controlled",
          controlled_legal_representation: true,
          ...COMPLETE_SECTIONS,
        },
        applicant: {
          date_of_birth: MINOR_DOB,
          receives_qualifying_benefit: false,
          receives_asylum_support: false,
        },
        proceeding_types: [
          { ccms_code: "SE003", client_involvement_type: "A" },
        ],
        capitals: NO_CAPITAL,
        cash_transactions: NO_CASH_TRANSACTIONS,
      });
    });

    it("uses the immigration proceeding placeholder when an under-18 CLR exemption prevents collecting a matter type", () => {
      expect(
        minor({
          "immigration-or-asylum": "yes",
          "controlled-legal-representation": "yes",
        }),
      ).to.deep.equal({
        assessment: {
          submission_date: SUBMISSION_DATE,
          level_of_help: "controlled",
          controlled_legal_representation: true,
          ...COMPLETE_SECTIONS,
        },
        applicant: {
          date_of_birth: MINOR_DOB,
          receives_qualifying_benefit: false,
          receives_asylum_support: false,
        },
        proceeding_types: [
          { ccms_code: "IM030", client_involvement_type: "A" },
        ],
        capitals: NO_CAPITAL,
        cash_transactions: NO_CASH_TRANSACTIONS,
      });
    });

    it("uses the immigration proceeding placeholder on the under-18 low-capital exemption route", () => {
      expect(
        minor({
          "immigration-or-asylum": "yes",
          "controlled-legal-representation": "no",
          "aggregated-means": "no",
          "regular-income": "no",
          "under-18-assets": "no",
        }),
      ).to.deep.equal({
        assessment: {
          submission_date: SUBMISSION_DATE,
          level_of_help: "controlled",
          controlled_legal_representation: false,
          not_aggregated_no_income_low_capital: true,
          ...COMPLETE_SECTIONS,
        },
        applicant: {
          date_of_birth: MINOR_DOB,
          receives_qualifying_benefit: false,
          receives_asylum_support: false,
        },
        proceeding_types: [
          { ccms_code: "IM030", client_involvement_type: "A" },
        ],
        capitals: NO_CAPITAL,
        cash_transactions: NO_CASH_TRANSACTIONS,
      });
    });

    it("ignores stale matter details and financial answers on both under-18 exemption routes", () => {
      const routes: ControlledWorkAnswers[] = [
        { "controlled-legal-representation": "yes" },
        {
          "controlled-legal-representation": "no",
          "aggregated-means": "no",
          "regular-income": "no",
          "under-18-assets": "no",
        },
      ];
      for (const route of routes) {
        const answers = deepFreeze({
          ...MINIMAL_MEANS,
          ...route,
          "immigration-or-asylum": "yes",
          "immigration-or-asylum-type": "asylum",
          "asylum-support": "yes",
        } as ControlledWorkAnswers);
        const payload = minor(answers, {
          bank_accounts: [{ amount: "10000" }],
        });

        expect(payload.proceeding_types).to.deep.equal([
          { ccms_code: "IM030", client_involvement_type: "A" },
        ]);
        expect(payload.applicant.receives_asylum_support).to.equal(false);
        expect(payload.capitals).to.deep.equal(NO_CAPITAL);
        expect(payload).to.not.have.property("dependants");
        expect(payload).to.not.have.property("regular_transactions");
      }
    });

    it("flags a non-aggregated client with no regular income and low capital", () => {
      const payload = minor({
        "immigration-or-asylum": "no",
        "controlled-legal-representation": "no",
        "aggregated-means": "no",
        "regular-income": "no",
        "under-18-assets": "no",
      });
      expect(payload.assessment).to.deep.equal({
        submission_date: SUBMISSION_DATE,
        level_of_help: "controlled",
        controlled_legal_representation: false,
        not_aggregated_no_income_low_capital: true,
        ...COMPLETE_SECTIONS,
      });
      expect(payload.proceeding_types).to.deep.equal([
        { ccms_code: "SE003", client_involvement_type: "A" },
      ]);
      expect(payload).to.not.have.property("dependants");
    });

    it("retains CCQ's matter-type mapping on every under-18 means-tested route", () => {
      const routes: ControlledWorkAnswers[] = [
        { "controlled-legal-representation": "no", "aggregated-means": "yes" },
        {
          "controlled-legal-representation": "no",
          "aggregated-means": "no",
          "regular-income": "yes",
        },
        {
          "controlled-legal-representation": "no",
          "aggregated-means": "no",
          "regular-income": "no",
          "under-18-assets": "yes",
        },
      ];
      const matterTypes = [
        ["immigration_clr", "IM030"],
        ["immigration_legal_help", "IA031"],
        ["asylum", "IA031"],
      ] as const;
      for (const route of routes) {
        for (const [matterType, ccmsCode] of matterTypes) {
          const payload = minor(
            {
              ...MINIMAL_MEANS,
              ...route,
              "immigration-or-asylum": "yes",
              "immigration-or-asylum-type": matterType,
              "asylum-support": "no",
            },
            MINIMAL_COLLECTIONS,
          );
          expect(payload.proceeding_types).to.deep.equal([
            { ccms_code: ccmsCode, client_involvement_type: "A" },
          ]);
          expect(payload.dependants).to.deep.equal([]);
        }
      }
    });

    it("keeps the selected matter type when an under-18 client is exempt due to asylum support", () => {
      const payload = minor({
        "immigration-or-asylum": "yes",
        "controlled-legal-representation": "no",
        "aggregated-means": "yes",
        "immigration-or-asylum-type": "asylum",
        "asylum-support": "yes",
      });
      expect(payload.proceeding_types).to.deep.equal([
        { ccms_code: "IA031", client_involvement_type: "A" },
      ]);
      expect(payload.applicant.receives_asylum_support).to.equal(true);
    });

    it("still rejects missing matter details for means-tested minors and adults", () => {
      const answers: ControlledWorkAnswers = {
        ...MINIMAL_MEANS,
        "immigration-or-asylum": "yes",
        "controlled-legal-representation": "no",
        "aggregated-means": "yes",
        "asylum-support": "no",
      };
      expectRejected(
        () => minor(answers, MINIMAL_COLLECTIONS),
        "incomplete_answers",
      );
      expectRejected(
        () => build(answers, MINIMAL_COLLECTIONS),
        "incomplete_answers",
      );
      expectRejected(
        () =>
          minor(
            {
              ...answers,
              "immigration-or-asylum-type": "asylum",
              "asylum-support": undefined,
            },
            MINIMAL_COLLECTIONS,
          ),
        "incomplete_answers",
      );
    });

    it("sends the flag as false, then the full means assessment, when a non-aggregated client has regular income", () => {
      const payload = minor(
        {
          ...MINIMAL_MEANS,
          "controlled-legal-representation": "no",
          "aggregated-means": "no",
          "regular-income": "yes",
        } as ControlledWorkAnswers,
        MINIMAL_COLLECTIONS,
      );
      expect(payload.assessment.not_aggregated_no_income_low_capital).to.equal(
        false,
      );
      expect(payload.dependants).to.deep.equal([]);
      expect(payload.irregular_incomes).to.deep.equal({ payments: [] });
      expect(payload.proceeding_types).to.deep.equal([
        { ccms_code: "SE003", client_involvement_type: "A" },
      ]);
    });

    it("sends the flag as false when means are aggregated, as CCQ does whenever the step applies", () => {
      const payload = minor(
        {
          ...MINIMAL_MEANS,
          "controlled-legal-representation": "no",
          "aggregated-means": "yes",
        } as ControlledWorkAnswers,
        MINIMAL_COLLECTIONS,
      );
      expect(payload.assessment.not_aggregated_no_income_low_capital).to.equal(
        false,
      );
      expect(payload.assessment.controlled_legal_representation).to.equal(
        false,
      );
    });

    it("ignores under-18 answers once the client is an adult", () => {
      const payload = build(
        {
          ...MINIMAL_MEANS,
          "controlled-legal-representation": "yes",
          "aggregated-means": "no",
        } as ControlledWorkAnswers,
        MINIMAL_COLLECTIONS,
      );
      expect(payload.assessment.controlled_legal_representation).to.equal(
        false,
      );
      expect(payload.assessment).to.not.have.property(
        "not_aggregated_no_income_low_capital",
      );
    });
  });

  describe("dates", () => {
    it("uses the UK calendar date of submission", () => {
      const payload = build(MINIMAL_MEANS, MINIMAL_COLLECTIONS, {
        now: new Date("2027-03-31T23:30:00.000Z"),
      });
      expect(payload.assessment.submission_date).to.equal("2027-04-01");
    });

    it("clamps derived leap-day dates of birth to 28 February", () => {
      const payload = build(
        {
          ...MINIMAL_MEANS,
          partner: "yes",
          "partner-over-60": "no",
          "partner-employment-status": "unemployed",
          "partner-receives-benefits": "no",
          ...NO_PARTNER_OTHER_INCOME,
          partner_maintenance_payments_relevant: "no",
          partner_legal_aid_payments_relevant: "no",
          "partner-additional-property-owned": "none",
          partner_investments_relevant: "no",
          partner_valuables_relevant: "no",
          "partner-assets-completed": "yes",
          "adult-dependants": "yes",
          "adult-dependants-count": "1",
          "dependants-get-income": "no",
        } as ControlledWorkAnswers,
        { ...MINIMAL_COLLECTIONS, partner_bank_accounts: [{ amount: "0" }] },
        { now: new Date("2028-02-29T12:00:00.000Z") },
      );
      expect(payload.assessment.submission_date).to.equal("2028-02-29");
      expect(payload.partner?.partner.date_of_birth).to.equal("1978-02-28");
      expect(
        payload.dependants?.map((dependant) => dependant.date_of_birth),
      ).to.deep.equal(["2007-02-28"]);
    });

    it("gives the same payload for the same inputs", () => {
      expect(build(MINIMAL_MEANS, MINIMAL_COLLECTIONS)).to.deep.equal(
        build(MINIMAL_MEANS, MINIMAL_COLLECTIONS),
      );
    });
  });

  describe("rejection", () => {
    it("rejects incomplete answers", () => {
      const { "other-income-completed": _completed, ...incomplete } =
        MINIMAL_MEANS;
      expectRejected(
        () => build(incomplete, MINIMAL_COLLECTIONS),
        "incomplete_answers",
      );
      expectRejected(() => build({}, {}), "incomplete_answers");
    });

    it("rejects dependant counts that do not satisfy the journey requirements", () => {
      expectRejected(
        () =>
          build(
            {
              ...MINIMAL_MEANS,
              "child-dependants": "yes",
              "child-dependants-count": "0",
            },
            MINIMAL_COLLECTIONS,
          ),
        "incomplete_answers",
      );
    });

    it("rejects a missing or invalid client date of birth", () => {
      for (const clientDateOfBirth of [
        undefined,
        "",
        "17/05/1980",
        "2026-02-30",
        "2027-01-01",
        19800517,
      ]) {
        expectRejected(
          () =>
            build(MINIMAL_MEANS, MINIMAL_COLLECTIONS, { clientDateOfBirth }),
          "invalid_date_of_birth",
        );
      }
    });

    it("rejects an invalid submission date", () => {
      expectRejected(
        () =>
          build(MINIMAL_MEANS, MINIMAL_COLLECTIONS, {
            now: new Date("invalid"),
          }),
        "invalid_reference_date",
      );
    });

    it("never includes rejected values in the error message", () => {
      try {
        build(MINIMAL_MEANS, { bank_accounts: [{ amount: "secret-123" }] });
        expect.fail("expected an error");
      } catch (error) {
        expect(error).to.be.instanceOf(ControlledWorkCfePayloadError);
        expect((error as Error).message)
          .to.include("bank_accounts[0].amount")
          .and.not.include("secret-123");
      }
    });
  });

  describe("session wrapper", () => {
    const caseId = "case-1";
    const session = (): FinancialEligibilitySession =>
      ({
        financialEligibilityDrafts: {
          [caseId]: { ...MINIMAL_MEANS, "unrelated-draft-answer": "kept" },
          "case-2": { "immigration-or-asylum": "yes" },
        },
        casePatternDrafts: {
          [caseId]: {
            assets: {
              bank_accounts: [{ amount: "42", account_in_dispute: "yes" }],
            },
            income: { incomes: [{ income_type: "employment" }] },
          },
        },
      }) as unknown as FinancialEligibilitySession;

    it("builds the payload from the case's saved answers and active rows without modifying the session", () => {
      const saved = session();
      const before = structuredClone(saved);
      const payload = buildControlledWorkCfeAssessmentFromSession(
        deepFreeze(saved),
        caseId,
        ADULT_DOB,
        NOW,
      );
      expect(saved).to.deep.equal(before);
      expect(payload).to.deep.equal(
        build(MINIMAL_MEANS, {
          bank_accounts: [{ amount: "42", account_in_dispute: "yes" }],
        }),
      );
      expect(payload.capitals.bank_accounts).to.deep.equal([
        {
          value: 42,
          description: "Liquid Asset",
          subject_matter_of_dispute: true,
        },
      ]);
      expect(payload).to.not.have.property("employment_details");
    });

    it("reads legacy controlled-work answers and rejects a case with no answers", () => {
      const legacy = {
        controlledWorkAnswers: { [caseId]: MINIMAL_MEANS },
        casePatternDrafts: {
          [caseId]: { assets: { bank_accounts: [{ amount: "0" }] } },
        },
      } as unknown as FinancialEligibilitySession;
      expect(
        buildControlledWorkCfeAssessmentFromSession(
          legacy,
          caseId,
          ADULT_DOB,
          NOW,
        ),
      ).to.deep.equal(build(MINIMAL_MEANS, MINIMAL_COLLECTIONS));
      expectRejected(
        () =>
          buildControlledWorkCfeAssessmentFromSession(
            session(),
            "missing-case",
            ADULT_DOB,
            NOW,
          ),
        "incomplete_answers",
      );
    });

    it("builds an exempt under-18 immigration matter from the session without changing stale answers", () => {
      const saved = {
        financialEligibilityDrafts: {
          [caseId]: {
            "immigration-or-asylum": "yes",
            "controlled-legal-representation": "yes",
            "immigration-or-asylum-type": "asylum",
            "asylum-support": "yes",
          },
        },
        casePatternDrafts: {
          [caseId]: { assets: { bank_accounts: [{ amount: "10000" }] } },
        },
      } as unknown as FinancialEligibilitySession;
      const before = structuredClone(saved);

      const payload = buildControlledWorkCfeAssessmentFromSession(
        deepFreeze(saved),
        caseId,
        MINOR_DOB,
        NOW,
      );

      expect(saved).to.deep.equal(before);
      expect(payload.proceeding_types).to.deep.equal([
        { ccms_code: "IM030", client_involvement_type: "A" },
      ]);
      expect(payload.applicant.receives_asylum_support).to.equal(false);
      expect(payload.capitals).to.deep.equal(NO_CAPITAL);
    });
  });

  describe("compatibility with the existing CFE client", () => {
    const eligibleResponse = (ccmsCode: string): CfeAssessmentResponse => {
      const proceedingResult = {
        ccms_code: ccmsCode,
        client_involvement_type: "A",
        upper_threshold: 0,
        lower_threshold: 0,
        result: "eligible",
      } as const;
      return {
        timestamp: "2026-11-13T00:00:00Z",
        version: "7",
        success: true,
        result_summary: {
          overall_result: {
            result: "eligible",
            capital_contribution: 0,
            income_contribution: 0,
            proceeding_types: [proceedingResult],
          },
          gross_income: {
            total_gross_income: 0,
            combined_total_gross_income: 0,
            proceeding_types: [proceedingResult],
          },
          disposable_income: { total_disposable_income: 0 },
          capital: { assessed_capital: 0 },
        },
        assessment: { id: "test", level_of_help: "controlled", remarks: {} },
      };
    };

    it("is assignable to the client's request type and serialises without loss", () => {
      const payload: CfeAssessmentRequest = build(
        MINIMAL_MEANS,
        MINIMAL_COLLECTIONS,
      );
      expect(JSON.parse(JSON.stringify(payload))).to.deep.equal(payload);
    });

    it("is posted unchanged by CfeClient.submitAssessment", async () => {
      const response = eligibleResponse("SE003");
      const bodies: unknown[] = [];
      const client = new CfeClient({
        baseUrl: "https://cfe.example.test",
        fetchImpl: async (_input, init) => {
          bodies.push(JSON.parse(String(init?.body)));
          return new Response(JSON.stringify(response), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        },
      });
      const payload = build(
        {
          ...MINIMAL_MEANS,
          housing_benefit_relevant: "yes",
          housing_benefit_value: "40",
          housing_benefit_frequency: "monthly",
        },
        MINIMAL_COLLECTIONS,
      );

      await client.submitAssessment(payload);

      expect(bodies).to.deep.equal([payload]);
    });

    it("posts both exempt under-18 requests and accepts an eligible-shaped mocked response", async () => {
      const response = eligibleResponse("IM030");
      const bodies: unknown[] = [];
      const client = new CfeClient({
        baseUrl: "https://cfe.example.test",
        fetchImpl: async (_input, init) => {
          bodies.push(JSON.parse(String(init?.body)));
          return new Response(JSON.stringify(response), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        },
      });
      const scenarios: ControlledWorkAnswers[] = [
        {
          "immigration-or-asylum": "yes",
          "controlled-legal-representation": "yes",
        },
        {
          "immigration-or-asylum": "yes",
          "controlled-legal-representation": "no",
          "aggregated-means": "no",
          "regular-income": "no",
          "under-18-assets": "no",
        },
      ];
      const payloads: CfeAssessmentRequest[] = [];
      for (const answers of scenarios) {
        const payload: CfeAssessmentRequest = build(
          answers,
          {},
          { clientDateOfBirth: MINOR_DOB },
        );
        payloads.push(payload);
        const result = await client.submitAssessment(payload);
        expect(result.result_summary.overall_result.result).to.equal(
          "eligible",
        );
      }

      expect(bodies).to.deep.equal(payloads);
      expect(payloads.map((payload) => payload.proceeding_types)).to.deep.equal(
        [
          [{ ccms_code: "IM030", client_involvement_type: "A" }],
          [{ ccms_code: "IM030", client_involvement_type: "A" }],
        ],
      );
    });
  });

  describe("amount conversion", () => {
    it("parses amounts as CCQ's Gbp type does, rounding half up to pence", () => {
      const cases: Array<[unknown, number]> = [
        ["£1,234.565", 1234.57],
        ["0.125", 0.13],
        ["0.124", 0.12],
        ["1.005", 1.01],
        [" 12 ", 12],
        [".5", 0.5],
        ["5.", 5],
        ["-0", 0],
        [0, 0],
        [0.1, 0.1],
        ["9007199254740.99", 9007199254740.99],
      ];
      for (const [value, expected] of cases) {
        expect(parseMoney(value, "amount"), String(value)).to.equal(expected);
      }
      expect(Object.is(parseMoney("-0", "amount"), 0)).to.equal(true);
    });

    it("rejects amounts that are not non-negative money", () => {
      for (const value of [
        undefined,
        null,
        "",
        ".",
        "-1",
        "1e3",
        "1,23",
        "abc",
        Number.NaN,
        Infinity,
        -5,
        true,
      ]) {
        expect(() => parseMoney(value, "amount"), String(value)).to.throw(
          ControlledWorkCfePayloadError,
        );
      }
    });

    it("adds amounts without floating-point drift", () => {
      expect(addMoney(0.1, 0.2)).to.equal(0.3);
      expect(addMoney(1234.56, 0.44)).to.equal(1235);
    });

    it("parses ownership percentages and rejects values outside the allowed range", () => {
      expect(parsePercentage("100", "percentage")).to.equal(100);
      expect(() => parsePercentage("0", "percentage")).to.throw(
        ControlledWorkCfePayloadError,
      );
      expect(() => parsePercentage("101", "percentage")).to.throw(
        ControlledWorkCfePayloadError,
      );
    });

    it("rejects unknown employment frequency options", () => {
      expect(() =>
        translateFrequency(EMPLOYMENT_FREQUENCIES, "fortnightly", "frequency"),
      ).to.throw(ControlledWorkCfePayloadError);
    });
  });
});
