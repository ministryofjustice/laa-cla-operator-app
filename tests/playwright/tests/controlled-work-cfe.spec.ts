import type { Page } from "@playwright/test";
import { test, expect } from "../fixtures/index.js";
import { AddClientDetailsPage } from "../pages/AddClientDetailsPage.js";

async function start(
  page: Page,
  caseId: string,
  year: number,
  error = false,
): Promise<void> {
  const path = `/case/${caseId}/add-client-details`;
  await page.goto(`/test-auth/login?next=${encodeURIComponent(path)}`);
  const details = new AddClientDetailsPage(page);
  await details.fillValidForm();
  await details.dateOfBirthYearInput.fill(String(year));
  if (error) {
    await details.dateOfBirthDayInput.fill("31");
    await details.dateOfBirthMonthInput.fill("12");
  }
  await page
    .getByRole("button", { name: "Check financial eligibility" })
    .click();
}

async function singleAnswer(page: Page, answer: "Yes" | "No"): Promise<void> {
  await page.getByRole("radio", { name: answer, exact: true }).check();
  await page.getByRole("button", { name: "Save and continue" }).click();
}

async function noToVisibleQuestions(page: Page): Promise<void> {
  const answers = page.locator('input[type="radio"][value="no"]:visible');
  for (const answer of await answers.all()) await answer.check();
  await page.getByRole("button", { name: "Save and continue" }).click();
}

test.describe("Controlled-work CFE submission (mocked responses, not live CFE evidence)", () => {
  for (const passported of [true, false]) {
    test(`adult ${passported ? "passported" : "non-passported"} route`, async ({
      page,
    }) => {
      const caseId = passported ? "CFE-MOCK-PASSPORT" : "CFE-MOCK-MEANS";
      await start(page, caseId, 1980);
      await singleAnswer(page, "No");
      await page.locator('input[name="partner"][value="no"]').check();
      await page
        .locator(
          `input[name="passporting"][value="${passported ? "yes" : "no"}"]`,
        )
        .check();
      await page.getByRole("button", { name: "Save and continue" }).click();
      if (!passported) {
        await noToVisibleQuestions(page);
        await page.getByRole("radio", { name: "Unemployed" }).check();
        await page.getByRole("button", { name: "Save and continue" }).click();
        await singleAnswer(page, "No");
        await noToVisibleQuestions(page);
        await noToVisibleQuestions(page);
      }
      await singleAnswer(page, "No");
      if (!passported) {
        await page.locator('input[name="housing_payments"]').fill("100");
        await page.getByRole("radio", { name: "Every month" }).check();
        await noToVisibleQuestions(page);
      }
      await singleAnswer(page, "No");
      await page.getByLabel("Total money in bank account").fill("0");
      await noToVisibleQuestions(page);
      await expect(page).toHaveURL(
        new RegExp(
          `/cases/${caseId}/cfe-eligibility/change/check-answers$`,
          "u",
        ),
      );
      await page.getByRole("button", { name: "Prepare submission" }).click();
      await expect(page).toHaveURL(new RegExp("/submission-ready$", "u"));
      await expect(
        page.getByRole("heading", { name: "Financial eligibility result" }),
      ).toBeVisible();
      await expect(page.getByText("eligible", { exact: true })).toBeVisible();
      await expect(
        page.getByText("Gross income: Applicant total gross income per month"),
      ).toBeVisible();
      await expect(
        page.getByText("Disposable income: Total disposable income per month"),
      ).toBeVisible();
      await expect(page.getByText("Capital: Assessed capital")).toBeVisible();
      await expect(page.getByText('["mock-remark"]')).toBeVisible();
      await page.getByText("Inspect CFE request and response").click();
      await expect(
        page.getByText(`"receives_qualifying_benefit": ${String(passported)}`, {
          exact: false,
        }),
      ).toBeVisible();
      const originalResponse = await page
        .getByText('"timestamp"', { exact: false })
        .textContent();
      await page
        .getByRole("link", { name: "Return to check your answers" })
        .click();
      await page.getByRole("button", { name: "Prepare submission" }).click();
      await expect(page).toHaveURL(new RegExp("/submission-ready$", "u"));
      await page.getByText("Inspect CFE request and response").click();
      await expect(page.getByText('"timestamp"', { exact: false })).toHaveText(
        originalResponse ?? "",
      );
    });
  }

  for (const error of [false, true]) {
    test(`under-18 CLR ${error ? "error response" : "result and refresh"}`, async ({
      page,
      checkAccessibility,
    }) => {
      const caseId = error ? "CFE-MOCK-ERROR" : "CFE-MOCK-CLR";
      await start(page, caseId, new Date().getFullYear() - 10, error);
      await singleAnswer(page, "No");
      await singleAnswer(page, "Yes");
      await expect(page).toHaveURL(
        new RegExp(
          `/cases/${caseId}/cfe-eligibility/change/check-answers$`,
          "u",
        ),
      );
      await page.getByRole("button", { name: "Prepare submission" }).click();
      if (error) {
        await expect(page).toHaveURL(new RegExp("/check-answers$", "u"));
        await expect(
          page.getByText(
            "The assessment service could not complete the request. No result was returned.",
          ),
        ).toBeVisible();
      } else {
        await expect(page).toHaveURL(new RegExp("/submission-ready$", "u"));
        await expect(
          page.getByRole("heading", { name: "Financial eligibility result" }),
        ).toBeVisible();
        await expect(
          page.getByText("This result has not been saved to the case.", {
            exact: false,
          }),
        ).toBeVisible();
        await expect(page.getByText("eligible", { exact: true })).toBeVisible();
        await checkAccessibility();
        await page.getByText("Inspect CFE request and response").click();
        await expect(
          page.getByText('"submission_date"', { exact: false }),
        ).toBeVisible();
        await expect(
          page.getByText('"controlled_legal_representation": true', {
            exact: false,
          }),
        ).toBeVisible();
        const originalResponse = await page
          .getByText('"timestamp"', { exact: false })
          .textContent();
        await page.reload();
        await expect(page.getByText("eligible", { exact: true })).toBeVisible();
        await page
          .getByRole("link", { name: "Return to check your answers" })
          .click();
        await page.getByRole("button", { name: "Prepare submission" }).click();
        await expect(page).toHaveURL(new RegExp("/submission-ready$", "u"));
        await page.getByText("Inspect CFE request and response").click();
        await expect(
          page.getByText('"timestamp"', { exact: false }),
        ).toHaveText(originalResponse ?? "");
      }
    });
  }
});
