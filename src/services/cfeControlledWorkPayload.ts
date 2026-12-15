import {
  CONTROLLED_WORK_STEP_CODES as STEPS,
  type ControlledWorkAnswers,
  type ControlledWorkContext,
  type ControlledWorkStepCode,
} from "#packages/cfe-eligibility-journey/src/controlledWork/controlledWorkTypes.js";
import {
  deriveControlledWorkContext,
  isControlledWorkChildcareEligible,
  isControlledWorkComplete,
  resolveControlledWorkJourney,
} from "#packages/cfe-eligibility-journey/src/controlledWork/controlledWorkSteps.js";
import {
  CONTROLLED_WORK_DATA_KEYS as KEYS,
  type ControlledWorkActiveCollections,
} from "#packages/cfe-eligibility-journey/src/controlledWork/controlledWorkEffects.js";
import { readControlledWorkAnswers } from "#packages/cfe-eligibility-journey/src/controlledWork/controlledWorkSession.js";
import {
  parseIsoDate,
  ukCalendarDate,
} from "#packages/cfe-eligibility-journey/src/clientAge.js";
import type { FinancialEligibilitySession } from "#packages/cfe-eligibility-journey/src/context.type.js";
import { dateYearsBefore } from "#src/services/cfeControlledWorkDependants.js";
import {
  ControlledWorkCfePayloadError,
  type CfeControlledWorkDependant,
  type CfeControlledWorkPartner,
  type CfeControlledWorkProperties,
  type CfeRegularTransaction,
  type ControlledWorkCfeAssessmentRequest,
} from "#src/services/cfeControlledWorkPayloadTypes.js";
import {
  CLIENT_EMPLOYMENT_FIELDS,
  PARTNER_EMPLOYMENT_FIELDS,
  buildBenefits,
  buildEmploymentSections,
  buildHousingBenefit,
  buildHousingPayment,
  buildIrregularIncomePayments,
  buildOutgoings,
  buildRegularIncome,
  type AnswerLookup,
  type HousingCostsPage,
} from "#src/services/cfeControlledWorkPayloadIncome.js";
import {
  EMPTY_MAIN_HOME,
  buildAdditionalProperties,
  buildBankAccounts,
  buildMainHome,
  buildNonLiquidCapital,
  buildPartnerAdditionalProperties,
} from "#src/services/cfeControlledWorkPayloadCapital.js";
import {
  EMPLOYMENT_FREQUENCIES,
  NO_ANSWER,
  YES_ANSWER,
  asRow,
  invalidAnswer,
  parseMoney,
  translateFrequency,
} from "#src/services/cfeControlledWorkPayloadValues.js";

const ADULT_DEPENDANT_AGE = 21;
const CHILD_DEPENDANT_WITH_INCOME_AGE = 17;
const CHILD_DEPENDANT_AGE = 11;
const PARTNER_OVER_60_AGE = 70;
const PARTNER_AGE = 50;
const NO_DEPENDANTS = 0;
const ZERO_ASSETS_VALUE = 0;
const MONTH_INDEX_OFFSET = 1;
const ISO_DATE_LENGTH = 10;
const ISO_DATE_START = 0;
const CLIENT_INVOLVEMENT_APPLICANT = "A";
const NO_ROWS = 0;

/** CCQ `ProceedingsPayloadService::PROCEEDING_TYPES` for controlled work. */
const PROCEEDING_CODES = {
  immigration: "IM030",
  asylum: "IA031",
  other: "SE003",
} as const;

/** Each repeating collection and the step whose page collects it. */
const COLLECTION_STEPS = [
  [STEPS.dependantIncomeDetails, KEYS.dependantIncomeCollection],
  [STEPS.income, KEYS.incomeCollection],
  [STEPS.partnerIncome, KEYS.partnerIncomeCollection],
  [STEPS.benefitDetails, KEYS.benefitCollection],
  [STEPS.partnerBenefitDetails, KEYS.partnerBenefitCollection],
  [STEPS.additionalPropertyDetails, KEYS.additionalPropertyCollection],
  [
    STEPS.partnerAdditionalPropertyDetails,
    KEYS.partnerAdditionalPropertyCollection,
  ],
  [STEPS.assets, KEYS.assetBankAccountCollection],
  [STEPS.partnerAssets, KEYS.partnerAssetBankAccountCollection],
] as const;

type CollectionCode = keyof ControlledWorkActiveCollections;

export interface ControlledWorkCfePayloadInput {
  /** The case's saved controlled-work answers; inapplicable answers are ignored. */
  answers: Readonly<ControlledWorkAnswers>;
  /** The case's saved repeating rows by collection; collections of inapplicable steps are ignored. */
  collections: Readonly<ControlledWorkActiveCollections>;
  /** The client's date of birth from the loaded case, as ISO `YYYY-MM-DD`. */
  clientDateOfBirth: unknown;
  /** The instant of submission; its UK calendar date is the submission date and the base for derived dates. */
  now: Date;
}

interface ResolvedAssessment {
  answers: AnswerLookup;
  steps: ReadonlySet<ControlledWorkStepCode>;
  collections: Readonly<ControlledWorkActiveCollections>;
  referenceDate: Date;
  smodApplies: boolean;
}

/**
 * Checks whether a step applies to the confirmed route.
 * @param {ResolvedAssessment} assessment The resolved assessment
 * @param {ControlledWorkStepCode} step The step code
 * @returns {boolean} Whether the step applies
 */
function has(
  assessment: ResolvedAssessment,
  step: ControlledWorkStepCode,
): boolean {
  return assessment.steps.has(step);
}

/**
 * Reads the rows of an applicable step's collection, which must contain at least one row.
 * @param {ResolvedAssessment} assessment The resolved assessment
 * @param {CollectionCode} collection The collection code
 * @returns {readonly unknown[]} The rows, or none when the step does not apply
 */
function rowsFor(
  assessment: ResolvedAssessment,
  collection: CollectionCode,
): readonly unknown[] {
  const [step] = COLLECTION_STEPS.find(([, code]) => code === collection) ?? [];
  if (step === undefined || !has(assessment, step)) {
    return [];
  }
  const {
    collections: { [collection]: rows },
  } = assessment;
  if (!Array.isArray(rows) || rows.length === NO_ROWS) {
    throw new ControlledWorkCfePayloadError(
      "incomplete_answers",
      `Cannot build the CFE request: ${collection} has no rows`,
    );
  }
  return rows;
}

/**
 * Converts the submission instant to its UK calendar date at UTC midnight, so derived dates are deterministic.
 * @param {Date} now The submission instant
 * @returns {Date} The UK calendar date
 */
function referenceDateFor(now: Date): Date {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new ControlledWorkCfePayloadError(
      "invalid_reference_date",
      "Cannot build the CFE request without a valid submission date",
    );
  }
  const { year, month, day } = ukCalendarDate(now);
  return new Date(Date.UTC(year, month - MONTH_INDEX_OFFSET, day));
}

/**
 * Resolves the confirmed route, rejecting assessments the journey does not consider complete.
 * @param {ControlledWorkCfePayloadInput} input The saved answers, collections and case facts
 * @returns {ResolvedAssessment} Only the answers and steps on the active route
 */
function resolveAssessment(
  input: ControlledWorkCfePayloadInput,
): ResolvedAssessment {
  const referenceDate = referenceDateFor(input.now);
  const ageContext = deriveControlledWorkContext(
    input.clientDateOfBirth,
    input.now,
  );
  if (ageContext.isUnder18 === undefined) {
    throw new ControlledWorkCfePayloadError(
      "invalid_date_of_birth",
      "Cannot build the CFE request without a valid client date of birth",
    );
  }
  const answers = { ...input.answers };
  const context: ControlledWorkContext = {
    ...ageContext,
    eligibleForChildcareCosts: isControlledWorkChildcareEligible(
      answers,
      input.collections[KEYS.incomeCollection],
      input.collections[KEYS.partnerIncomeCollection],
    ),
  };
  if (!isControlledWorkComplete(answers, context)) {
    throw new ControlledWorkCfePayloadError(
      "incomplete_answers",
      "Cannot build the CFE request: the eligibility answers are incomplete",
    );
  }

  const resolved = resolveControlledWorkJourney(answers, context);
  return {
    answers: resolved.answers,
    steps: new Set(resolved.steps),
    collections: input.collections,
    referenceDate,
    smodApplies: resolved.answers["immigration-or-asylum"] === NO_ANSWER,
  };
}

/**
 * Builds the assessment section, including CCQ's under-18 flags when their steps apply.
 * @param {ResolvedAssessment} assessment The resolved assessment
 * @returns {ControlledWorkCfeAssessmentRequest["assessment"]} The assessment section
 */
function buildAssessmentSection(
  assessment: ResolvedAssessment,
): ControlledWorkCfeAssessmentRequest["assessment"] {
  const { answers } = assessment;
  return {
    submission_date: assessment.referenceDate
      .toISOString()
      .slice(ISO_DATE_START, ISO_DATE_LENGTH),
    level_of_help: "controlled",
    controlled_legal_representation:
      has(assessment, STEPS.under18Clr) &&
      answers["controlled-legal-representation"] === YES_ANSWER,
    section_gross_income: "complete",
    section_disposable_income: "complete",
    section_capital: "complete",
    ...(has(assessment, STEPS.aggregatedMeans)
      ? {
          not_aggregated_no_income_low_capital:
            answers["aggregated-means"] === NO_ANSWER &&
            answers["regular-income"] === NO_ANSWER &&
            answers["under-18-assets"] === NO_ANSWER,
        }
      : {}),
  };
}

/**
 * Maps the matter answers to CCQ proceeding types, using the agreed placeholder on under-18 exemption routes.
 * @param {ResolvedAssessment} assessment The resolved assessment
 * @returns {ControlledWorkCfeAssessmentRequest["proceeding_types"]} The proceeding type for the assessment
 */
function buildProceedingTypes(
  assessment: ResolvedAssessment,
): ControlledWorkCfeAssessmentRequest["proceeding_types"] {
  const { answers } = assessment;
  const isUnder18ExemptRoute =
    has(assessment, STEPS.under18Clr) &&
    !has(assessment, STEPS.applicant) &&
    !has(assessment, STEPS.asylumSupport);
  if (isUnder18ExemptRoute) {
    const ccmsCode =
      answers["immigration-or-asylum"] === YES_ANSWER
        ? PROCEEDING_CODES.immigration
        : PROCEEDING_CODES.other;
    return [
      {
        ccms_code: ccmsCode,
        client_involvement_type: CLIENT_INVOLVEMENT_APPLICANT,
      },
    ];
  }

  let ccmsCode: string = PROCEEDING_CODES.other;
  if (answers["immigration-or-asylum"] === YES_ANSWER) {
    const { "immigration-or-asylum-type": matterType } = answers;
    if (matterType === undefined) {
      throw new ControlledWorkCfePayloadError(
        "unresolved_matter_type",
        "Cannot build the CFE request: the immigration or asylum matter type was not asked on this route",
      );
    } else {
      ccmsCode =
        matterType === "immigration_clr"
          ? PROCEEDING_CODES.immigration
          : PROCEEDING_CODES.asylum;
    }
  }
  return [
    {
      ccms_code: ccmsCode,
      client_involvement_type: CLIENT_INVOLVEMENT_APPLICANT,
    },
  ];
}

/**
 * Reads a dependant count, which is present only when its category was selected.
 * @param {AnswerLookup} answers The active answers
 * @param {string} category `child` or `adult`
 * @returns {number} The number of dependants in the category
 */
function dependantCount(
  answers: AnswerLookup,
  category: "child" | "adult",
): number {
  if (answers[`${category}-dependants`] !== YES_ANSWER) return NO_DEPENDANTS;
  const count = Number(answers[`${category}-dependants-count`]);
  return Number.isInteger(count) && count > NO_DEPENDANTS
    ? count
    : invalidAnswer(`${category}-dependants-count`);
}

/**
 * Builds CCQ's dependant records: adults first, then children, paired in order with any income rows.
 * @param {ResolvedAssessment} assessment The resolved assessment
 * @returns {CfeControlledWorkDependant[]} The dependants
 */
function buildDependants(
  assessment: ResolvedAssessment,
): CfeControlledWorkDependant[] {
  const people = [
    ...Array<"adult">(dependantCount(assessment.answers, "adult")).fill(
      "adult",
    ),
    ...Array<"child">(dependantCount(assessment.answers, "child")).fill(
      "child",
    ),
  ];
  const incomes = rowsFor(assessment, KEYS.dependantIncomeCollection);
  if (incomes.length > people.length) {
    invalidAnswer(KEYS.dependantIncomeCollection);
  }

  return people.map((person, index) => {
    const incomeRow =
      index < incomes.length
        ? asRow(incomes[index], `${KEYS.dependantIncomeCollection}[${index}]`)
        : undefined;
    let age = CHILD_DEPENDANT_AGE;
    if (person === "adult") age = ADULT_DEPENDANT_AGE;
    else if (incomeRow !== undefined) age = CHILD_DEPENDANT_WITH_INCOME_AGE;
    /**
     * Names a field of the current row for error messages.
     * @param {string} name The field name
     * @returns {string} The qualified field name
     */
    const field = (name: string): string =>
      `${KEYS.dependantIncomeCollection}[${index}].${name}`;
    return {
      date_of_birth: dateYearsBefore(assessment.referenceDate, age),
      in_full_time_education: person === "child",
      relationship: person === "adult" ? "adult_relative" : "child_relative",
      assets_value: ZERO_ASSETS_VALUE,
      ...(incomeRow === undefined
        ? {}
        : {
            income: {
              frequency: translateFrequency(
                EMPLOYMENT_FREQUENCIES,
                incomeRow.frequency,
                field("frequency"),
              ),
              amount: parseMoney(incomeRow.amount, field("amount")),
            },
          }),
    };
  });
}

/**
 * Finds the housing-cost page on the client's route, if any.
 * @param {ResolvedAssessment} assessment The resolved assessment
 * @returns {HousingCostsPage | undefined} The applicable page
 */
function housingCostsPage(
  assessment: ResolvedAssessment,
): HousingCostsPage | undefined {
  if (has(assessment, STEPS.mortgageOrLoanPayment)) return "mortgage_or_loan";
  if (has(assessment, STEPS.sharedOwnershipHousingCosts)) {
    return "shared_ownership";
  }
  if (has(assessment, STEPS.housingCosts)) {
    return "housing_costs";
  }
  return undefined;
}

/**
 * Builds the client's regular transactions in CCQ's order: income, outgoings, housing, benefits, Housing Benefit.
 * @param {ResolvedAssessment} assessment The resolved assessment
 * @returns {CfeRegularTransaction[] | undefined} The transactions, or undefined when no source page applies
 */
function buildClientRegularTransactions(
  assessment: ResolvedAssessment,
): CfeRegularTransaction[] | undefined {
  const housingPage = housingCostsPage(assessment);
  const hasOtherIncome = has(assessment, STEPS.otherIncome);
  const hasOutgoings = has(assessment, STEPS.outgoings);
  const hasBenefits = has(assessment, STEPS.benefitDetails);
  if (
    !hasOtherIncome &&
    !hasOutgoings &&
    !hasBenefits &&
    housingPage === undefined
  ) {
    return undefined;
  }

  const { answers } = assessment;
  return [
    ...(hasOtherIncome ? buildRegularIncome(answers, "") : []),
    ...(hasOutgoings ? buildOutgoings(answers, "") : []),
    ...(housingPage === undefined
      ? []
      : buildHousingPayment(answers, housingPage)),
    ...buildBenefits(
      rowsFor(assessment, KEYS.benefitCollection),
      KEYS.benefitCollection,
    ),
    ...(housingPage === undefined
      ? []
      : buildHousingBenefit(answers, housingPage)),
  ];
}

/**
 * Builds the main home and additional properties, adding CCQ's empty main home when only additional properties exist.
 * @param {ResolvedAssessment} assessment The resolved assessment
 * @returns {CfeControlledWorkProperties | undefined} The properties, or undefined when none are owned
 */
function buildProperties(
  assessment: ResolvedAssessment,
): CfeControlledWorkProperties | undefined {
  const { answers, smodApplies } = assessment;
  const mainHome = has(assessment, STEPS.propertyEntry)
    ? buildMainHome(answers, smodApplies)
    : undefined;
  const additionalProperties = has(assessment, STEPS.additionalPropertyDetails)
    ? buildAdditionalProperties(
        rowsFor(assessment, KEYS.additionalPropertyCollection),
        answers["additional-property-owned"],
        smodApplies,
      )
    : undefined;
  if (mainHome === undefined && additionalProperties === undefined) {
    return undefined;
  }

  return {
    main_home: mainHome ?? { ...EMPTY_MAIN_HOME },
    ...(additionalProperties === undefined
      ? {}
      : { additional_properties: additionalProperties }),
  };
}

/**
 * Builds CCQ's nested partner section. Financial arrays are empty when their pages do not apply.
 * @param {ResolvedAssessment} assessment The resolved assessment
 * @returns {CfeControlledWorkPartner} The partner section
 */
function buildPartner(
  assessment: ResolvedAssessment,
): CfeControlledWorkPartner {
  const { answers } = assessment;
  const prefix = "partner_";
  const hasOtherIncome = has(assessment, STEPS.partnerOtherIncome);
  const hasOutgoings = has(assessment, STEPS.partnerOutgoings);
  const employment = buildEmploymentSections(
    rowsFor(assessment, KEYS.partnerIncomeCollection),
    PARTNER_EMPLOYMENT_FIELDS,
  );
  const regularTransactions =
    hasOtherIncome || hasOutgoings
      ? [
          ...(hasOtherIncome ? buildRegularIncome(answers, prefix) : []),
          ...(hasOutgoings ? buildOutgoings(answers, prefix) : []),
          ...buildBenefits(
            rowsFor(assessment, KEYS.partnerBenefitCollection),
            KEYS.partnerBenefitCollection,
          ),
        ]
      : [];

  return {
    partner: {
      date_of_birth: dateYearsBefore(
        assessment.referenceDate,
        answers["partner-over-60"] === YES_ANSWER
          ? PARTNER_OVER_60_AGE
          : PARTNER_AGE,
      ),
    },
    irregular_incomes: hasOtherIncome
      ? buildIrregularIncomePayments(answers, prefix)
      : [],
    employment_details: employment.employment,
    self_employment_details: employment.selfEmployment,
    regular_transactions: regularTransactions,
    additional_properties: buildPartnerAdditionalProperties(
      rowsFor(assessment, KEYS.partnerAdditionalPropertyCollection),
      answers["partner-additional-property-owned"],
    ),
    dependants: [],
    vehicles: [],
    ...(has(assessment, STEPS.partnerAssets)
      ? {
          capitals: {
            bank_accounts: buildBankAccounts(
              rowsFor(assessment, KEYS.partnerAssetBankAccountCollection),
              KEYS.partnerAssetBankAccountCollection,
              false,
            ),
            non_liquid_capital: buildNonLiquidCapital(answers, prefix, false),
          },
        }
      : {}),
  };
}

/**
 * Converts confirmed controlled-work eligibility answers into a CFE v7 assessment request, following the
 * request CCQ builds for the same answers. Only answers and rows on the active route are used, and the
 * input is never modified.
 * @param {ControlledWorkCfePayloadInput} input The saved answers, collections and case facts
 * @returns {ControlledWorkCfeAssessmentRequest} A request accepted by `CfeClient.submitAssessment()`
 * @throws {ControlledWorkCfePayloadError} When the answers are incomplete, invalid or cannot be mapped
 */
export function buildControlledWorkCfeAssessment(
  input: ControlledWorkCfePayloadInput,
): ControlledWorkCfeAssessmentRequest {
  const assessment = resolveAssessment(input);
  const { answers, smodApplies } = assessment;
  const dateOfBirth =
    parseIsoDate(input.clientDateOfBirth) === null
      ? ""
      : String(input.clientDateOfBirth).trim();

  const request: ControlledWorkCfeAssessmentRequest = {
    assessment: buildAssessmentSection(assessment),
    applicant: {
      date_of_birth: dateOfBirth,
      receives_qualifying_benefit:
        has(assessment, STEPS.applicant) && answers.passporting === YES_ANSWER,
      receives_asylum_support:
        has(assessment, STEPS.asylumSupport) &&
        answers["asylum-support"] === YES_ANSWER,
    },
    proceeding_types: buildProceedingTypes(assessment),
    capitals: {
      bank_accounts: buildBankAccounts(
        rowsFor(assessment, KEYS.assetBankAccountCollection),
        KEYS.assetBankAccountCollection,
        smodApplies,
      ),
      non_liquid_capital: has(assessment, STEPS.assets)
        ? buildNonLiquidCapital(answers, "", smodApplies)
        : [],
    },
    cash_transactions: { income: [], outgoings: [] },
  };

  return {
    ...request,
    ...buildIncomeSections(assessment),
    ...buildOtherSections(assessment),
  };
}

/**
 * Builds the client's dependants, employment and irregular income sections when their pages apply.
 * @param {ResolvedAssessment} assessment The resolved assessment
 * @returns {Partial<ControlledWorkCfeAssessmentRequest>} The applicable sections
 */
function buildIncomeSections(
  assessment: ResolvedAssessment,
): Partial<ControlledWorkCfeAssessmentRequest> {
  const request: Partial<ControlledWorkCfeAssessmentRequest> = {};
  if (has(assessment, STEPS.dependantDetails)) {
    request.dependants = buildDependants(assessment);
  }
  if (has(assessment, STEPS.income)) {
    const { employment, selfEmployment } = buildEmploymentSections(
      rowsFor(assessment, KEYS.incomeCollection),
      CLIENT_EMPLOYMENT_FIELDS,
    );
    request.employment_details = employment;
    request.self_employment_details = selfEmployment;
  }
  if (has(assessment, STEPS.otherIncome)) {
    request.irregular_incomes = {
      payments: buildIrregularIncomePayments(assessment.answers, ""),
    };
  }
  return request;
}

/**
 * Builds the regular transactions, properties and partner sections when their pages apply.
 * @param {ResolvedAssessment} assessment The resolved assessment
 * @returns {Partial<ControlledWorkCfeAssessmentRequest>} The applicable sections
 */
function buildOtherSections(
  assessment: ResolvedAssessment,
): Partial<ControlledWorkCfeAssessmentRequest> {
  const request: Partial<ControlledWorkCfeAssessmentRequest> = {};
  const regularTransactions = buildClientRegularTransactions(assessment);
  if (regularTransactions !== undefined) {
    request.regular_transactions = regularTransactions;
  }
  const properties = buildProperties(assessment);
  if (properties !== undefined) {
    request.properties = properties;
  }
  if (has(assessment, STEPS.partnerDetails)) {
    request.partner = buildPartner(assessment);
  }
  return request;
}

/**
 * Reads a case's saved answers and repeating rows from the session, without modifying it, and builds the CFE request.
 * @param {FinancialEligibilitySession} session The session holding the case's eligibility drafts
 * @param {string} caseId The case whose answers are assessed
 * @param {unknown} clientDateOfBirth The client's date of birth from the loaded case
 * @param {Date} now The submission instant
 * @returns {ControlledWorkCfeAssessmentRequest} The CFE request
 * @throws {ControlledWorkCfePayloadError} When the answers are incomplete, invalid or cannot be mapped
 */
export function buildControlledWorkCfeAssessmentFromSession(
  session: Readonly<FinancialEligibilitySession>,
  caseId: string,
  clientDateOfBirth: unknown,
  now: Date,
): ControlledWorkCfeAssessmentRequest {
  const casePatterns: Partial<
    Record<string, Partial<Record<string, unknown>>>
  > = session.casePatternDrafts?.[caseId] ?? {};
  const collections: ControlledWorkActiveCollections = {};
  for (const [step, collection] of COLLECTION_STEPS) {
    const rows = casePatterns[step]?.[collection];
    if (Array.isArray(rows)) {
      collections[collection] = rows.map((row: unknown) =>
        typeof row === "object" && row !== null ? { ...row } : row,
      );
    }
  }

  return buildControlledWorkCfeAssessment({
    answers: readControlledWorkAnswers(session, caseId),
    collections,
    clientDateOfBirth,
    now,
  });
}
