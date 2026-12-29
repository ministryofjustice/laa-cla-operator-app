import { http, HttpResponse } from "msw";

const proceedingResult = {
  ccms_code: "DA001",
  client_involvement_type: "A",
  upper_threshold: 10000,
  lower_threshold: 0,
  result: "eligible",
};
const assessmentCounts = new Map<string, number>();

export const cfeMockResponseHandlers = [
  http.get(
    "https://cfe-civil-staging.cloud-platform.service.justice.gov.uk/state_benefit_type",
    () =>
      HttpResponse.json([{ name: "Child Benefit", label: "child_benefit" }]),
  ),
  http.post(
    "https://cfe-civil-staging.cloud-platform.service.justice.gov.uk/v7/assessments",
    async ({ request }) => {
      const requestBody = (await request.json()) as {
        assessment?: { level_of_help?: string };
        applicant?: { date_of_birth?: string };
      };

      if (
        requestBody.assessment?.level_of_help !== "controlled" ||
        typeof requestBody.applicant?.date_of_birth !== "string"
      ) {
        return HttpResponse.json(
          { detail: "Unexpected test request" },
          { status: 422 },
        );
      }

      if (requestBody.applicant.date_of_birth.endsWith("-12-31")) {
        return HttpResponse.json({ detail: "Mock failure" }, { status: 503 });
      }
      const requestKey = JSON.stringify(requestBody);
      const assessmentCount = (assessmentCounts.get(requestKey) ?? 0) + 1;
      assessmentCounts.set(requestKey, assessmentCount);
      const totalGrossIncome = 1234;
      const ineligibleGrossIncome =
        requestBody.applicant.date_of_birth ===
        `${new Date().getFullYear() - 11}-03-27`;
      return HttpResponse.json({
        timestamp: "2026-11-05T00:00:00Z",
        version: "7",
        success: true,
        result_summary: {
          overall_result: {
            result: ineligibleGrossIncome ? "ineligible" : "eligible",
            capital_contribution: 0,
            income_contribution: 0,
            proceeding_types: [
              ineligibleGrossIncome
                ? { ...proceedingResult, result: "ineligible" }
                : proceedingResult,
            ],
          },
          gross_income: {
            total_gross_income: totalGrossIncome,
            combined_total_gross_income: totalGrossIncome,
            proceeding_types: [
              ineligibleGrossIncome
                ? { ...proceedingResult, result: "ineligible" }
                : proceedingResult,
            ],
          },
          disposable_income: {
            total_disposable_income: 1100,
            total_outgoings_and_allowances: 134,
            proceeding_types: [proceedingResult],
          },
          capital: {
            total_liquid: 125,
            total_capital: 125,
            assessed_capital: 125,
            proceeding_types: [proceedingResult],
          },
        },
        assessment: {
          id: `mock-assessment-${assessmentCount}`,
          level_of_help: "controlled",
          remarks: {
            client_outgoings_housing_cost: {
              amount_variation: ["mock-remark"],
            },
          },
        },
      });
    },
  ),
];
