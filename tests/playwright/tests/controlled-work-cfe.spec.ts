import type { Page } from "@playwright/test";
import { test, expect } from "../fixtures/index.js";
import {
  enterEligibility,
  login,
  singleAnswer,
  startFromDetails,
} from "../utils/controlledWorkJourney.js";

async function noToVisibleQuestions(page: Page): Promise<void> {
  const answers = page.locator('input[type="radio"][value="no"]:visible');
  for (const answer of await answers.all()) await answer.check();
  await page.getByRole("button", { name: "Save and continue" }).click();
}

test.describe("Controlled-work CFE submission (mocked responses, not live CFE evidence)", () => {
  test("highlights only ineligible totals without displaying proceeding outcomes", async ({
    page,
    checkAccessibility,
  }) => {
    await login(page, "/case/CFE-MOCK-INELIGIBLE/client-details");
    await enterEligibility(page);
    await singleAnswer(page, "Yes");
    await page.getByRole("button", { name: "Prepare submission" }).click();
    await expect(page).toHaveURL(new RegExp("/submission-ready$", "u"));

    const boxes = page.locator(".cfe-summary-box");
    const gross = boxes.filter({ hasText: "Gross monthly income" });
    await expect(gross).toHaveClass(/cfe-summary-box--ineligible/u);
    await expect(gross).toHaveCSS("background-color", "rgb(202, 53, 53)");
    await expect(gross.getByText("Ineligible", { exact: true })).toBeVisible();
    await expect(
      boxes.filter({ hasText: "Disposable monthly income" }),
    ).not.toHaveClass(/cfe-summary-box--ineligible/u);
    await expect(boxes.filter({ hasText: "Capital" })).not.toHaveClass(
      /cfe-summary-box--ineligible/u,
    );
    await expect(
      page.getByRole("heading", { name: "Proceeding outcomes" }),
    ).toHaveCount(0);
    await checkAccessibility();
  });

  test("discard from review clears controlled-work answers and exits to case details", async ({
    page,
  }) => {
    const caseId = "CFE-MOCK-DISCARD";
    const journeyPath = `/cases/${caseId}/cfe-eligibility/change`;
    await startFromDetails(page, caseId, new Date().getFullYear() - 10);
    await singleAnswer(page, "Yes");
    await expect(page).toHaveURL(`${journeyPath}/check-answers`);
    await expect(
      page.getByText("Is this an immigration or asylum matter?"),
    ).toHaveCount(0);
    await page.getByRole("link", { name: "Discard changes" }).click();
    await page.getByRole("button", { name: "Discard changes" }).click();
    await expect(page).toHaveURL(`/case/${caseId}/client-details`);
    await page.goto(`${journeyPath}/check-answers`);
    await expect(page).toHaveURL(`${journeyPath}/under-18-clr`);
    await expect(
      page.getByRole("radio", { name: "No", exact: true }),
    ).not.toBeChecked();
  });

  for (const passported of [true, false]) {
    test(`adult ${passported ? "passported" : "non-passported"} route`, async ({
      page,
    }) => {
      const caseId = passported ? "CFE-MOCK-PASSPORT" : "CFE-MOCK-MEANS";
      await startFromDetails(page, caseId, 1980);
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
      await page.getByLabel("Total money in bank account").fill("25");
      await page
        .locator('input[name="account_in_dispute_0"][value="yes"]')
        .check();
      await noToVisibleQuestions(page);
      await expect(page).toHaveURL(
        new RegExp(
          `/cases/${caseId}/cfe-eligibility/change/check-answers$`,
          "u",
        ),
      );
      await expect(
        page.getByText("Is this an immigration or asylum matter?"),
      ).toHaveCount(0);
      await page.getByRole("button", { name: "Prepare submission" }).click();
      await expect(page).toHaveURL(new RegExp("/submission-ready$", "u"));
      await expect(
        page.getByRole("heading", { name: "Financial eligibility result" }),
      ).toBeVisible();
      await expect(page.getByText("Eligible", { exact: true })).toBeVisible();
      await expect(
        page.getByRole("heading", {
          name: "Your client's key eligibility totals",
        }),
      ).toBeVisible();
      await expect(page.getByText("£1,234", { exact: true })).toBeVisible();
      await page.getByText("Gross income", { exact: true }).click();
      await expect(
        page.getByText("Applicant total gross income per month"),
      ).toBeVisible();
      await page.getByText("Disposable income", { exact: true }).click();
      await expect(
        page.getByText("Total disposable income per month"),
      ).toBeVisible();
      await page.getByText("Capital", { exact: true }).last().click();
      await expect(page.getByText("Assessed capital")).toBeVisible();
      await page.getByText("Remarks and reasons", { exact: true }).click();
      await expect(page.getByText('["mock-remark"]')).toBeVisible();
      await page.getByText("Inspect CFE request and response").click();
      await expect(
        page.getByText('"subject_matter_of_dispute": true', { exact: false }),
      ).toBeVisible();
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
      await startFromDetails(
        page,
        caseId,
        new Date().getFullYear() - 10,
        error,
      );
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
          page.getByRole("link", { name: "Continue to diversity" }),
        ).toHaveCount(0);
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
        await expect(page.getByText("Eligible", { exact: true })).toBeVisible();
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
        await expect(page.getByText("Eligible", { exact: true })).toBeVisible();
        await page
          .getByRole("link", { name: "Return to check your answers" })
          .click();
        await page.getByRole("button", { name: "Prepare submission" }).click();
        await expect(page).toHaveURL(new RegExp("/submission-ready$", "u"));
        await page.getByText("Inspect CFE request and response").click();
        await expect(
          page.getByText('"timestamp"', { exact: false }),
        ).toHaveText(originalResponse ?? "");
        await page
          .getByRole("link", { name: "Return to case details" })
          .click();
        await expect(page).toHaveURL(`/case/${caseId}/client-details`);
        await enterEligibility(page);
        await expect(page).toHaveURL(new RegExp("/check-answers$", "u"));
      }
    });
  }
});
