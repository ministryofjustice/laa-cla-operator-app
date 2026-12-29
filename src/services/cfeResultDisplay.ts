import type { CfeAssessmentResponse } from "#src/services/cfeClient.js";

const MIN_REMARK_ITEMS = 1;
const MAX_CURRENCY_FRACTION_DIGITS = 2;
const MIN_CURRENCY_FRACTION_DIGITS = 0;

interface CfeBreakdownLine {
  label: string;
  amount: string;
}

interface CfeBreakdownGroup {
  section: string;
  items: CfeBreakdownLine[];
}

interface CfeSummaryTotal {
  label: string;
  amount: string;
  status: "ineligible" | "default";
}

/**
 * Selects the available headline monthly totals returned by CFE.
 * @param {CfeAssessmentResponse} response Validated CFE response.
 * @returns {CfeSummaryTotal[]} Available summary totals in display order.
 */
export function getSummaryTotals(
  response: CfeAssessmentResponse,
): CfeSummaryTotal[] {
  const { result_summary: summary } = response;
  const currency = new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: MAX_CURRENCY_FRACTION_DIGITS,
    minimumFractionDigits: MIN_CURRENCY_FRACTION_DIGITS,
  });
  const totals = [
    {
      label: "Gross monthly income",
      value: summary.gross_income.combined_total_gross_income,
      proceedings: summary.gross_income.proceeding_types,
    },
    {
      label: "Disposable monthly income",
      value:
        summary.disposable_income.combined_total_disposable_income ??
        summary.disposable_income.total_disposable_income,
      proceedings: summary.disposable_income.proceeding_types,
    },
    {
      label: "Capital",
      value:
        summary.capital.combined_assessed_capital ??
        summary.capital.assessed_capital ??
        summary.capital.total_capital,
      proceedings: summary.capital.proceeding_types,
    },
  ];

  return totals.flatMap(({ label, value, proceedings }) =>
    typeof value === "number" && Number.isFinite(value)
      ? [
          {
            label,
            amount: currency.format(value),
            status:
              proceedings?.some(({ result }) => result === "ineligible") ===
              true
                ? ("ineligible" as const)
                : ("default" as const),
          },
        ]
      : [],
  );
}

/**
 * Selects only numeric values actually returned by CFE for the result display.
 * @param {CfeAssessmentResponse} response Validated CFE response.
 * @returns {CfeBreakdownGroup[]} Grouped values for the template.
 */
export function getBreakdown(
  response: CfeAssessmentResponse,
): CfeBreakdownGroup[] {
  const groups = new Map<string, CfeBreakdownLine[]>();
  const currency = new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  });
  /**
   * Adds a returned finite amount without defaulting missing values to zero.
   * @param {string} section Display section.
   * @param {string} label Amount label.
   * @param {unknown} value Candidate response value.
   * @returns {void} Adds a line only for a finite numeric value.
   */
  const addNumber = (section: string, label: string, value: unknown): void => {
    if (typeof value === "number" && Number.isFinite(value)) {
      const items = groups.get(section) ?? [];
      items.push({ label, amount: currency.format(value) });
      groups.set(section, items);
    }
  };
  const { result_summary: summary } = response;

  addNumber(
    "Gross income",
    "Applicant total gross income per month",
    summary.gross_income.total_gross_income,
  );
  addNumber(
    "Gross income",
    "Applicant and partner gross income per month",
    summary.gross_income.combined_total_gross_income,
  );
  addNumber(
    "Gross income",
    "Partner total gross income per month",
    summary.partner_gross_income?.total_gross_income,
  );
  addNumber(
    "Disposable income",
    "Overall income contribution",
    summary.overall_result.income_contribution,
  );
  addNumber(
    "Capital",
    "Overall capital contribution",
    summary.overall_result.capital_contribution,
  );

  for (const [section, values] of [
    ["Disposable income", summary.disposable_income],
    ["Partner disposable income", summary.partner_disposable_income],
  ] as const) {
    if (values === undefined) {
      continue;
    }
    addNumber(
      section,
      "Total disposable income per month",
      values.total_disposable_income,
    );
    addNumber(
      section,
      "Total outgoings and allowances per month",
      values.total_outgoings_and_allowances,
    );
    addNumber(section, "Income contribution", values.income_contribution);
    addNumber(
      section,
      "Combined total disposable income per month",
      values.combined_total_disposable_income,
    );
    addNumber(
      section,
      "Combined outgoings and allowances per month",
      values.combined_total_outgoings_and_allowances,
    );
  }

  for (const [section, values] of [
    ["Capital", summary.capital],
    ["Partner capital", summary.partner_capital],
  ] as const) {
    if (values === undefined) {
      continue;
    }
    addNumber(section, "Assessed capital", values.assessed_capital);
    addNumber(section, "Total liquid capital", values.total_liquid);
    addNumber(section, "Total non-liquid capital", values.total_non_liquid);
    addNumber(section, "Total vehicle capital", values.total_vehicle);
    addNumber(section, "Total property capital", values.total_property);
    addNumber(section, "Total capital", values.total_capital);
    addNumber(
      section,
      "Total capital including SMOD",
      values.total_capital_with_smod,
    );
    addNumber(section, "Capital contribution", values.capital_contribution);
    addNumber(
      section,
      "Combined assessed capital",
      values.combined_assessed_capital,
    );
  }

  return Array.from(groups, ([section, items]) => ({ section, items }));
}

/**
 * Exposes non-empty CFE remarks without inventing user-facing explanations.
 * @param {CfeAssessmentResponse} response Validated CFE response.
 * @returns {Array<{ label: string; detail: string }>} Non-empty remark paths and exact returned details.
 */
export function getRemarks(response: CfeAssessmentResponse): Array<{
  label: string;
  detail: string;
}> {
  const {
    assessment: { remarks },
  } = response;
  if (remarks === undefined) {
    return [];
  }

  const flattened: Array<{ label: string; detail: string }> = [];
  /**
   * Flattens only returned remark values for safe escaped display.
   * @param {unknown} value CFE remark value.
   * @param {string} path Current path in the returned remark structure.
   * @returns {void} Adds non-empty returned arrays to the display list.
   */
  const visit = (value: unknown, path: string): void => {
    if (Array.isArray(value)) {
      if (value.length >= MIN_REMARK_ITEMS) {
        flattened.push({ label: path, detail: JSON.stringify(value) });
      }
      return;
    }

    if (typeof value === "object" && value !== null) {
      for (const [key, nestedValue] of Object.entries(value)) {
        visit(nestedValue, path !== "" ? `${path}.${key}` : key);
      }
    } else if (typeof value === "string" && value !== "") {
      flattened.push({ label: path, detail: value });
    }
  };

  visit(remarks, "");
  return flattened;
}
