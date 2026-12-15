import type { Page } from "@playwright/test";
import { AddClientDetailsPage } from "../pages/AddClientDetailsPage.js";

export async function login(page: Page, path: string): Promise<void> {
  await page.goto(`/test-auth/login?next=${encodeURIComponent(path)}`);
}

export async function enterEligibility(page: Page): Promise<void> {
  await page
    .getByRole("link", { name: "Financial eligibility", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Enter financial eligibility" })
    .click();
}

export async function startFromDetails(
  page: Page,
  caseId: string,
  birthYear = 1990,
  useMockErrorDob = false,
): Promise<void> {
  await login(page, `/case/${caseId}/add-client-details`);
  const details = new AddClientDetailsPage(page);
  await details.fillValidForm();
  await details.dateOfBirthYearInput.fill(String(birthYear));
  if (useMockErrorDob) {
    await details.dateOfBirthDayInput.fill("31");
    await details.dateOfBirthMonthInput.fill("12");
  }
  await details.submit();
  await page.waitForURL(`/case/${caseId}/client-details`);
  await enterEligibility(page);
}

export async function singleAnswer(
  page: Page,
  answer: "Yes" | "No",
): Promise<void> {
  await page.getByRole("radio", { name: answer, exact: true }).check();
  await page.getByRole("button", { name: "Save and continue" }).click();
}
