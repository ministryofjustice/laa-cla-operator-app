import { test, expect } from "../fixtures/index.js";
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
    const entry = page.getByRole("button", {
      name: "Enter financial eligibility",
    });
    await expect(entry).toHaveAttribute("href", journeyPath(caseId));
    await entry.click();
    await expect(page).toHaveURL(
      `${journeyPath(caseId)}/immigration-or-asylum`,
    );
  });

  test("opens the matter question with the question left and guidance right", async ({
    page,
    checkAccessibility,
  }) => {
    await startFromDetails(page, "EL-MATTER-PAGE");
    await expect(page).toHaveURL(
      `${journeyPath("EL-MATTER-PAGE")}/immigration-or-asylum`,
    );

    const question = page
      .locator("h2")
      .filter({ hasText: "Is this an immigration or asylum matter?" });
    const guidance = page.locator("h2").filter({ hasText: "Guidance" });
    const leftColumn = page.locator(".govuk-grid-column-two-thirds");
    const rightColumn = page.locator(".govuk-grid-column-one-third");

    await expect(question).toBeVisible();
    await expect(guidance).toBeVisible();
    await expect(
      leftColumn.getByRole("radio", { name: "Yes", exact: true }),
    ).toBeVisible();
    await expect(
      rightColumn.getByRole("link", { name: "Controlled work (PDF, 599KB)" }),
    ).toHaveAttribute(
      "href",
      "https://assets.publishing.service.gov.uk/media/684ff44229fb1002010c4e6c/LC_s_guidance_on_determining_financial_eligibility__controlled_and_mediation_.pdf",
    );

    const submitButton = leftColumn.getByRole("button", {
      name: "Save and continue",
    });
    await expect(submitButton).toBeVisible();
    const questionBottom = await page
      .locator("#immigration-or-asylum")
      .evaluate((element) => element.getBoundingClientRect().bottom);
    const buttonTop = await submitButton.evaluate(
      (element) => element.getBoundingClientRect().top,
    );
    expect(buttonTop).toBeGreaterThan(questionBottom);
    await checkAccessibility();
  });

  test("requires a matter answer, saves it, and continues to under-18 CLR when applicable", async ({
    page,
  }) => {
    const caseId = "EL-MATTER-BRANCH";
    await startFromDetails(page, caseId, new Date().getFullYear() - 10);

    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).toHaveURL(
      `${journeyPath(caseId)}/immigration-or-asylum`,
    );
    await expect(page.locator(".govuk-error-summary")).toContainText(
      "Select yes if this is an immigration or asylum matter",
    );

    await page.getByRole("radio", { name: "Yes", exact: true }).check();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).toHaveURL(`${journeyPath(caseId)}/under-18-clr`);

    await page.goto(`${journeyPath(caseId)}/immigration-or-asylum`);
    await expect(
      page.getByRole("radio", { name: "Yes", exact: true }),
    ).toBeChecked();
    await page.getByRole("radio", { name: "No", exact: true }).check();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).toHaveURL(`${journeyPath(caseId)}/under-18-clr`);
  });

  test("validates and saves an immigration matter type, then prepopulates it on revisit", async ({
    page,
  }) => {
    const caseId = "EL-MATTER-TYPE";
    await startFromDetails(page, caseId);
    await page.getByRole("radio", { name: "Yes", exact: true }).check();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).toHaveURL(
      `${journeyPath(caseId)}/immigration-or-asylum-type`,
    );

    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "What type of immigration or asylum matter is this?",
      }),
    ).toBeVisible();
    await expect(page.locator(".govuk-hint")).toContainText(
      "Guidance for these matters is in paragraphs 24 to 30, 32(1) and 32A(1) of Part 1 of Schedule 1 to the Legal Aid, Sentencing and Punishment of Offenders Act 2012 (LASPO).",
    );
    await expect(
      page.getByRole("link", {
        name: "Legal Aid, Sentencing and Punishment of Offenders Act 2012",
      }),
    ).toHaveAttribute(
      "href",
      "https://www.legislation.gov.uk/ukpga/2012/10/schedule/1",
    );
    await expect(
      page.getByRole("link", {
        name: "Legacy case Appeals and Reviews in the Upper Tribunal (PDF, 599KB)",
      }),
    ).toHaveAttribute(
      "href",
      "https://assets.publishing.service.gov.uk/media/684ff44229fb1002010c4e6c/LC_s_guidance_on_determining_financial_eligibility__controlled_and_mediation_.pdf#page=3",
    );

    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page.locator(".govuk-error-summary")).toContainText(
      "Select what type of immigration or asylum matter this is",
    );
    await page
      .getByRole("radio", {
        name: "Immigration - legal help or help at court",
        exact: true,
      })
      .check();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).toHaveURL(`${journeyPath(caseId)}/asylum-support`);

    await page.goto(`${journeyPath(caseId)}/immigration-or-asylum-type`);
    await expect(
      page.getByRole("radio", {
        name: "Immigration - legal help or help at court",
        exact: true,
      }),
    ).toBeChecked();
  });

  test("shows the matter type after an under-18 client enters the means route", async ({
    page,
  }) => {
    const caseId = "EL-CHILD-MATTER-TYPE";
    await startFromDetails(page, caseId, new Date().getFullYear() - 10);

    await page.getByRole("radio", { name: "Yes", exact: true }).check();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).toHaveURL(`${journeyPath(caseId)}/under-18-clr`);

    await page.getByRole("radio", { name: "No", exact: true }).check();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).toHaveURL(`${journeyPath(caseId)}/aggregated-means`);

    await page.getByRole("radio", { name: "Yes", exact: true }).check();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).toHaveURL(`${journeyPath(caseId)}/how-to-aggregate`);

    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(page).toHaveURL(
      `${journeyPath(caseId)}/immigration-or-asylum-type`,
    );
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

  test("saves client details and returns to the case homepage", async ({
    page,
  }) => {
    await login(page, detailsPath("EL-ADDRESS"));
    const details = new AddClientDetailsPage(page);
    await details.fillValidForm();
    await details.submit();
    await expect(page).toHaveURL(casePath("EL-ADDRESS"));
    await enterEligibility(page);
    await expect(page).toHaveURL(
      `${journeyPath("EL-ADDRESS")}/immigration-or-asylum`,
    );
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

    await expect(page).toHaveURL(`${path}/immigration-or-asylum`);
    await page.getByRole("radio", { name: "No", exact: true }).check();
    await page.getByRole("button", { name: "Save and continue" }).click();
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
    await expect(
      page.getByRole("link", { name: "Income (PDF, 599KB)" }),
    ).toHaveAttribute(
      "href",
      "https://assets.publishing.service.gov.uk/media/684ff44229fb1002010c4e6c/LC_s_guidance_on_determining_financial_eligibility__controlled_and_mediation_.pdf#page=49",
    );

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
    await expect(page).toHaveURL(`${path}/immigration-or-asylum`);
    await expect(
      page.getByText(
        "Complete or correct this answer before preparing the submission.",
      ),
    ).toBeVisible();
    await page.getByRole("radio", { name: "No", exact: true }).check();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).not.toHaveURL(`${path}/immigration-or-asylum`);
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
    await expect(page).toHaveURL(`${path}/immigration-or-asylum`);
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
    await singleAnswer(page, "No");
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
    await expect(page).toHaveURL(`${path}/immigration-or-asylum`);
    await expect(
      page.getByRole("radio", { name: "No", exact: true }),
    ).not.toBeChecked();
  });
});
