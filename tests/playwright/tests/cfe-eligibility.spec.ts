import { test, expect } from "../fixtures/index.js";
import type { Page } from "@playwright/test";
import { AddClientDetailsPage } from "../pages/AddClientDetailsPage.js";
import {
  enterEligibility,
  login,
  singleAnswer,
  startFromDetails,
} from "../utils/controlledWorkJourney.js";

const detailsPath = (caseId: string): string =>
  `/case/${caseId}/add-client-details`;
const casePath = (caseId: string): string => `/case/${caseId}/client-details`;
const journeyPath = (caseId: string): string =>
  `/cases/${caseId}/cfe-eligibility/change`;

const caseSectionLinks = [
  { text: "Client's details", path: "client-details" },
  { text: "Scope", path: "scope" },
  { text: "Financial eligibility", path: "financial-eligibility" },
  { text: "Diversity", path: "diversity" },
  { text: "Referral", path: "refer" },
  { text: "Case history", path: "case-history" },
];

const expectEligibilityCaseLayout = async (
  page: Page,
  caseId: string,
): Promise<void> => {
  const banner = page.locator(".pageHeaderBanner");
  await expect(banner).toHaveCount(1);
  await expect(banner.locator(".pageHeaderBanner__name")).toHaveText(
    "Jane Doe",
  );
  await expect(banner.locator(".pageHeaderBanner__ref")).toHaveText(caseId);
  await expect(page.getByText("Notepad", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save Notes" })).toBeVisible();
  await expect(page.locator("form")).toHaveCount(2);
  await expect(page.locator('form input[name="_csrf"]')).toHaveCount(2);
  await expect(page.locator("form .pageHeaderBanner")).toHaveCount(0);

  const navigation = page.getByRole("navigation", { name: "Case sections" });
  await expect(navigation).toHaveCount(1);
  await expect(navigation.locator('a[aria-current="page"]')).toHaveText(
    "Financial eligibility",
  );

  for (const section of caseSectionLinks) {
    await expect(
      navigation.getByRole("link", {
        name: section.text,
        exact: true,
      }),
    ).toHaveAttribute("href", `/case/${caseId}/${section.path}`);
  }
};

test.describe("Case details eligibility entry", () => {
  test("opens eligibility for the selected case without saving client details", async ({
    page,
  }) => {
    const caseId = "EL-EXISTING";
    await login(page, casePath(caseId));
    const link = page.getByRole("link", {
      name: "Financial eligibility",
      exact: true,
    });
    await expect(link).toHaveAttribute("href", "./financial-eligibility");
    await link.click();
    await expect(page).toHaveURL(`${journeyPath(caseId)}/applicant`);
    await expect(
      page.getByText("Does your client have a partner?", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Continue to diversity" }),
    ).toHaveCount(0);
  });

  test("skips the matter question for an under-18 client, including on an old link", async ({
    page,
    checkAccessibility,
  }) => {
    const caseId = "EL-MATTER-BRANCH";
    await startFromDetails(page, caseId, new Date().getFullYear() - 10);
    await expect(page).toHaveURL(`${journeyPath(caseId)}/under-18-clr`);
    await expect(
      page.getByText("Is this an immigration or asylum matter?"),
    ).toHaveCount(0);
    await page.goto(`${journeyPath(caseId)}/immigration-or-asylum`);
    await expect(page).toHaveURL(`${journeyPath(caseId)}/under-18-clr`);
    await checkAccessibility();
  });

  test("saves notes without validating or advancing the eligibility question", async ({
    page,
  }) => {
    const caseId = "EL-NOTEPAD";
    await startFromDetails(page, caseId, new Date().getFullYear() - 10);
    await page.getByLabel("Notepad").fill("Notes for this case");
    await page.getByRole("button", { name: "Save Notes" }).click();
    await expect(page).toHaveURL(`${journeyPath(caseId)}/under-18-clr`);
    await expect(page.locator(".govuk-error-summary")).toHaveCount(0);
    await expect(
      page.getByRole("radio", { name: "Yes", exact: true }),
    ).not.toBeChecked();
    await singleAnswer(page, "Yes");
    await expect(page.getByLabel("Notepad")).toBeVisible();
  });

  test("removes the eligibility button and still validates client details", async ({
    page,
  }) => {
    const path = detailsPath("EL-INVALID");
    await login(page, path);
    await expect(
      page.getByRole("button", { name: "Check financial eligibility" }),
    ).toHaveCount(0);
    const details = new AddClientDetailsPage(page);
    await details.fullNameInput.clear();
    await details.dateOfBirthDayInput.clear();
    await details.dateOfBirthMonthInput.clear();
    await details.dateOfBirthYearInput.clear();
    await details.submit();
    await expect(page).toHaveURL(path);
    await expect(page.locator(".govuk-error-summary")).toContainText(
      "Enter a valid date of birth",
    );
    await expect(page.locator(".govuk-error-summary")).toContainText(
      "Enter the client’s name",
    );
  });

  test("blocks the eligibility journey when the backend has no DOB", async ({
    page,
  }) => {
    const caseId = "EL-NO-DOB";
    await startFromDetails(page, caseId);

    await expect(page).toHaveURL(
      `${journeyPath(caseId)}/invalid-date-of-birth`,
    );
    await expect(
      page.getByRole("heading", { name: "Check the client date of birth" }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "You must enter a valid date of birth in client details before you can check financial eligibility.",
      ),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Return to client details" }),
    ).toHaveAttribute("href", casePath(caseId));

    await page.goto(journeyPath(caseId));
    await expect(page).toHaveURL(
      `${journeyPath(caseId)}/invalid-date-of-birth`,
    );
  });

  test("uses the case layout throughout eligibility, including validation, review, result and discard", async ({
    page,
  }) => {
    const caseId = "EL-CASE-LAYOUT";
    const path = journeyPath(caseId);
    await startFromDetails(page, caseId, new Date().getFullYear() - 10);
    await expect(page).toHaveURL(`${path}/under-18-clr`);
    await expectEligibilityCaseLayout(page, caseId);

    await page.getByRole("button", { name: "Save and continue" }).click();
    const errorSummary = page.locator(".govuk-error-summary");
    await expect(errorSummary).toContainText(
      "Select yes if the work is controlled legal representation (CLR)",
    );
    await expect(errorSummary.getByRole("link")).toHaveAttribute(
      "href",
      "#controlled-legal-representation",
    );
    await expectEligibilityCaseLayout(page, caseId);

    await singleAnswer(page, "No");
    await page.goto(`${path}/under-18-clr`);
    await expect(
      page.getByRole("radio", { name: "No", exact: true }),
    ).toBeChecked();
    await page.goto(`${path}/aggregated-means`);
    await singleAnswer(page, "No");
    await singleAnswer(page, "No");
    await singleAnswer(page, "No");
    await expect(page).toHaveURL(`${path}/check-answers`);
    await expectEligibilityCaseLayout(page, caseId);

    await page.getByRole("link", { name: "Discard changes" }).click();
    await expect(page).toHaveURL(`${path}/discard`);
    await expectEligibilityCaseLayout(page, caseId);
    await page
      .getByRole("link", { name: "Return to means assessment" })
      .click();
    await expect(page).toHaveURL(`${path}/check-answers`);

    await page.getByRole("button", { name: "Prepare submission" }).click();
    await expect(page).toHaveURL(`${path}/submission-ready`);
    await expectEligibilityCaseLayout(page, caseId);
    await page.getByLabel("Notepad").fill("Result noted");
    await page.getByRole("button", { name: "Save Notes" }).click();
    await expect(page).toHaveURL(`${path}/submission-ready`);
    await page.getByRole("link", { name: "Continue to diversity" }).click();
    await expect(page).toHaveURL(`/case/${caseId}/diversity`);

    await page.getByRole("link", { name: "Scope", exact: true }).click();
    await expect(page).toHaveURL(`/case/${caseId}/scope`);
  });

  test("saves client details and returns to the case homepage", async ({
    page,
  }) => {
    await login(page, detailsPath("EL-ADDRESS"));
    const details = new AddClientDetailsPage(page);
    await details.fillValidForm();
    await details.submit();
    await expect(page).toHaveURL(casePath("EL-ADDRESS"));
    await enterEligibility(page);
    await expect(page).toHaveURL(`${journeyPath("EL-ADDRESS")}/applicant`);
  });

  test("does not enter eligibility if saving client details fails", async ({
    page,
  }) => {
    await login(page, detailsPath("EL-SAVE-FAIL"));
    const details = new AddClientDetailsPage(page);
    await details.fillValidForm();
    await details.submit();
    await expect(page).toHaveURL(detailsPath("EL-SAVE-FAIL"));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("500");
  });

  test("completes under-18 no-income screening through the asset question", async ({
    page,
  }) => {
    const caseId = "EL-REGULAR-INCOME";
    const path = journeyPath(caseId);
    await startFromDetails(page, caseId, new Date().getFullYear() - 10);

    await expect(page).toHaveURL(`${path}/under-18-clr`);
    await page.getByRole("radio", { name: "No", exact: true }).check();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).toHaveURL(`${path}/aggregated-means`);
    await page.getByRole("radio", { name: "No", exact: true }).check();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).toHaveURL(`${path}/regular-income`);

    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "Does your client get regular income?",
      }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "For example, payment from a full time job or local authority financial support for a care leaver. If they get regular income, they must have a full means test.",
      ),
    ).toBeVisible();
    await expect(
      page.getByText("part-time earnings (less than 16 hours per week)"),
    ).toBeVisible();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).toHaveURL(`${path}/regular-income`);
    await expect(page.locator(".govuk-error-summary")).toContainText(
      "Select yes if your client gets regular income",
    );

    await page.getByRole("radio", { name: "No", exact: true }).check();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).toHaveURL(`${path}/under-18-assets`);
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "Does your client have assets worth £2,500 or more?",
      }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page.locator(".govuk-error-summary")).toContainText(
      "Select yes if your client has assets worth £2,500 or more",
    );
    await page.getByRole("radio", { name: "No", exact: true }).check();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).toHaveURL(`${path}/check-answers`);
    await page.getByRole("button", { name: "Prepare submission" }).click();
    await expect(page).toHaveURL(`${path}/submission-ready`);
    await page.getByText("Inspect CFE request and response").click();
    await expect(
      page.getByText('"not_aggregated_no_income_low_capital": true', {
        exact: false,
      }),
    ).toBeVisible();

    await page.goto(`${path}/regular-income`);
    await expect(
      page.getByRole("radio", { name: "No", exact: true }),
    ).toBeChecked();
  });

  test("an incomplete direct review returns to the first missing question", async ({
    page,
  }) => {
    const path = journeyPath("EL-INCOMPLETE");
    await login(page, `${path}/check-answers`);
    await expect(page).toHaveURL(`${path}/applicant`);
    await expect(
      page.getByText(
        "Complete or correct this answer before preparing the submission.",
      ),
    ).toBeVisible();
    await page.locator('input[name="partner"][value="no"]').check();
    await page.locator('input[name="passporting"][value="yes"]').check();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).not.toHaveURL(`${path}/applicant`);
    await expect(
      page.getByText(
        "Complete or correct this answer before preparing the submission.",
      ),
    ).toHaveCount(0);
  });

  test("direct access to preparation cannot bypass draft validation", async ({
    page,
  }) => {
    const path = journeyPath("EL-PREPARE-DIRECT");
    await login(page, `${path}/submission-ready`);
    await expect(page).toHaveURL(`${path}/applicant`);
    await expect(
      page.getByText(
        "Complete or correct this answer before preparing the submission.",
      ),
    ).toBeVisible();
  });

  test("discard confirmation returns to the journey or discards to case details", async ({
    page,
  }) => {
    const caseId = "EL-DISCARD";
    const path = journeyPath(caseId);
    await startFromDetails(page, caseId, new Date().getFullYear() - 10);
    await singleAnswer(page, "Yes");
    await expect(page).toHaveURL(`${path}/check-answers`);

    await page.getByRole("link", { name: "Discard changes" }).click();
    await expect(page).toHaveURL(`${path}/discard`);
    await page
      .getByRole("link", { name: "Return to means assessment" })
      .click();
    await expect(page).toHaveURL(`${path}/check-answers`);

    await page.getByRole("link", { name: "Discard changes" }).click();
    await page.getByRole("button", { name: "Discard changes" }).click();
    await expect(page).toHaveURL(casePath(caseId));
    await page.goto(path);
    await expect(page).toHaveURL(`${path}/under-18-clr`);
    await expect(
      page.getByRole("radio", { name: "No", exact: true }),
    ).not.toBeChecked();
  });
});
