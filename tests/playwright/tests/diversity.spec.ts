import { test, expect } from "../fixtures/index.js";

const casePath = "/case/JT-4272-9443/diversity";

test.describe("diversity data", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/test-auth/login?next=${encodeURIComponent(casePath)}`);
  });

  test("shows a message when diversity data has already been submitted", async ({
    page,
  }) => {
    await page.goto("/case/JT-4272-9444/diversity");

    await expect(
      page.getByText("Diversity data has been submitted for this case."),
    ).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Continue", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Skip this question" }),
    ).toHaveCount(0);
  });

  test("validates each question before continuing", async ({ page }) => {
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(
      page.getByText("Please select your gender").first(),
    ).toBeVisible();

    await page.getByRole("radio", { name: "Male", exact: true }).check();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "What is your ethnicity?" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(
      page.getByText("Please select your ethnicity").first(),
    ).toBeVisible();

    await page
      .getByRole("radio", { name: "Mixed: Other", exact: true })
      .check();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(
      page.getByRole("heading", {
        name: "Do you consider yourself to have a disability?",
      }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(
      page.getByText("Please select an option").first(),
    ).toBeVisible();
  });

  test("reviews, changes and submits answers", async ({ page }) => {
    await page.getByRole("radio", { name: "Male", exact: true }).check();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page
      .getByRole("radio", { name: "Mixed: Other", exact: true })
      .check();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByRole("radio", { name: "No", exact: true }).check();
    await page.getByRole("button", { name: "Continue", exact: true }).click();

    await expect(
      page.getByText("Thank the client for providing their answers."),
    ).toBeVisible();
    await expect(
      page.locator(".govuk-summary-list__row").filter({ hasText: "Gender" }),
    ).toContainText("Male");
    await expect(
      page.locator(".govuk-summary-list__row").filter({ hasText: "Ethnicity" }),
    ).toContainText("Mixed Other");
    await expect(
      page
        .locator(".govuk-summary-list__row")
        .filter({ hasText: "Disability" }),
    ).toContainText("NCD - Not Considered Disabled");

    await page
      .locator(".govuk-summary-list__row")
      .filter({ hasText: "Gender" })
      .getByRole("link", { name: /Change/ })
      .click();
    await page.getByRole("radio", { name: "Female", exact: true }).check();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page
      .getByRole("radio", { name: "Mixed: Other", exact: true })
      .check();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByRole("radio", { name: "No", exact: true }).check();
    await page.getByRole("button", { name: "Continue", exact: true }).click();

    await expect(
      page.locator(".govuk-summary-list__row").filter({ hasText: "Gender" }),
    ).toContainText("Female");
    await expect(
      page.locator(".govuk-summary-list__row").filter({ hasText: "Ethnicity" }),
    ).toContainText("Mixed Other");
    await expect(
      page
        .locator(".govuk-summary-list__row")
        .filter({ hasText: "Disability" }),
    ).toContainText("NCD - Not Considered Disabled");
    await page.getByRole("button", { name: "Submit", exact: true }).click();
    await expect(
      page.getByText("Diversity data submitted and stored."),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Continue to referral" }),
    ).toBeVisible();
  });

  test("skips all questions and submits the skipped answers", async ({
    page,
  }) => {
    for (const question of ["Gender", "Ethnicity", "Disability"]) {
      await page.getByRole("button", { name: "Skip this question" }).click();
      await expect(
        page.locator(".govuk-summary-list__row").filter({ hasText: question }),
      ).toContainText("Question skipped");
    }

    await page.getByRole("button", { name: "Submit", exact: true }).click();
    await expect(
      page.getByText("Diversity data submitted and stored."),
    ).toBeVisible();
  });
});
