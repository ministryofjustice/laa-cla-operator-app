import type { CfeAssessmentRequest } from "#src/services/cfeClient.js";

export type CfeIncomeFrequency =
  "weekly" | "two_weekly" | "four_weekly" | "monthly" | "three_monthly";

export interface CfeDependantIncome {
  frequency: CfeIncomeFrequency;
  amount: number;
}

export interface CfeControlledWorkDependant {
  date_of_birth: string;
  in_full_time_education: boolean;
  relationship: "adult_relative" | "child_relative";
  assets_value: number;
  income?: CfeDependantIncome;
}

export interface CfeEmploymentDetail {
  income: {
    frequency: CfeIncomeFrequency;
    gross: number;
    benefits_in_kind: number;
    tax: number;
    national_insurance: number;
    receiving_only_statutory_sick_or_maternity_pay: boolean;
  };
}

export interface CfeSelfEmploymentDetail {
  income: {
    frequency: CfeIncomeFrequency;
    gross: number;
    tax: number;
    national_insurance: number;
  };
}

export interface CfeIrregularIncomePayment {
  income_type: "student_loan" | "unspecified_source";
  frequency: "annual" | "monthly";
  amount: number;
}

export type CfeRegularTransactionCategory =
  | "friends_or_family"
  | "maintenance_in"
  | "property_or_lodger"
  | "pension"
  | "child_care"
  | "maintenance_out"
  | "legal_aid"
  | "rent_or_mortgage"
  | "benefits"
  | "housing_benefit";

export interface CfeRegularTransaction {
  operation: "credit" | "debit";
  category: CfeRegularTransactionCategory;
  frequency: CfeIncomeFrequency;
  amount: number;
}

export interface CfeCapitalItem {
  value: number;
  description: "Liquid Asset" | "Non Liquid Asset";
  subject_matter_of_dispute: boolean;
}

export interface CfeControlledWorkCapitals {
  bank_accounts: CfeCapitalItem[];
  non_liquid_capital: CfeCapitalItem[];
}

export interface CfeProperty {
  value: number;
  outstanding_mortgage: number;
  percentage_owned: number;
  subject_matter_of_dispute: boolean;
  shared_with_housing_assoc: boolean;
}

/** CCQ sends partner additional properties without a subject-matter-of-dispute flag. */
export type CfePartnerProperty = Omit<CfeProperty, "subject_matter_of_dispute">;

export interface CfeControlledWorkProperties {
  main_home: CfeProperty;
  additional_properties?: CfeProperty[];
}

export interface CfeControlledWorkPartner {
  /** CCQ also sends the deprecated `employed` flag, but only to v6; v7 rejects it. */
  partner: {
    date_of_birth: string;
  };
  irregular_incomes: CfeIrregularIncomePayment[];
  employment_details: CfeEmploymentDetail[];
  self_employment_details: CfeSelfEmploymentDetail[];
  regular_transactions: CfeRegularTransaction[];
  additional_properties: CfePartnerProperty[];
  dependants: CfeControlledWorkDependant[];
  vehicles: never[];
  capitals?: CfeControlledWorkCapitals;
}

/**
 * The controlled-work CFE v7 request. It extends the existing client contract with the optional
 * sections CCQ sends, so it can be passed directly to `CfeClient.submitAssessment()`.
 */
export interface ControlledWorkCfeAssessmentRequest extends CfeAssessmentRequest {
  assessment: CfeAssessmentRequest["assessment"] & {
    not_aggregated_no_income_low_capital?: boolean;
  };
  capitals: CfeAssessmentRequest["capitals"] & {
    bank_accounts: CfeCapitalItem[];
    non_liquid_capital: CfeCapitalItem[];
  };
  dependants?: CfeControlledWorkDependant[];
  employment_details?: CfeEmploymentDetail[];
  self_employment_details?: CfeSelfEmploymentDetail[];
  irregular_incomes?: { payments: CfeIrregularIncomePayment[] };
  regular_transactions?: CfeRegularTransaction[];
  properties?: CfeControlledWorkProperties;
  partner?: CfeControlledWorkPartner;
}

export type ControlledWorkCfePayloadErrorReason =
  | "invalid_reference_date"
  | "invalid_date_of_birth"
  | "incomplete_answers"
  | "invalid_answer"
  | "unresolved_matter_type";

/** Raised when confirmed answers cannot be converted into a valid CFE request. */
export class ControlledWorkCfePayloadError extends Error {
  public readonly reason: ControlledWorkCfePayloadErrorReason;

  /**
   * Creates a payload error with a machine-readable reason.
   * @param {ControlledWorkCfePayloadErrorReason} reason Why the payload could not be built
   * @param {string} message A description that never includes answer values
   */
  public constructor(
    reason: ControlledWorkCfePayloadErrorReason,
    message: string,
  ) {
    super(message);
    this.name = "ControlledWorkCfePayloadError";
    this.reason = reason;
  }
  /* c8 ignore next */
}
