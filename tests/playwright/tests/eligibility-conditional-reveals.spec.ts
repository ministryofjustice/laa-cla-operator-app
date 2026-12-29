import { test, expect } from "../fixtures/index.js";
import {
  singleAnswer,
  startFromDetails,
} from "../utils/controlledWorkJourney.js";

test("eligibility fields reveal immediately, hide on No, and retain valid answers", async ({
  page,
  checkAccessibility,
}) => {
  const caseId = "EL-REVEALS";
  const path = `/cases/${caseId}/cfe-eligibility/change`;
  await startFromDetails(page, caseId, 1980);
  await page.locator('input[name="partner"][value="no"]').check();
  await page.locator('input[name="passporting"][value="no"]').check();
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page).toHaveURL(`${path}/dependant-details`);

  await page.locator('input[name="child-dependants"][value="yes"]').check();
  await page.locator('input[name="adult-dependants"][value="no"]').check();
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page.locator(".govuk-error-summary")).toContainText(
    "Enter the number of child dependants",
  );
  await expect(
    page.locator('input[name="child-dependants-count"]'),
  ).toBeVisible();
  await page.locator('input[name="child-dependants"][value="no"]').check();

  for (const kind of ["child", "adult"]) {
    const yes = page.locator(`input[name="${kind}-dependants"][value="yes"]`);
    const no = page.locator(`input[name="${kind}-dependants"][value="no"]`);
    const count = page.locator(`input[name="${kind}-dependants-count"]`);
    await expect(count).toBeHidden();
    await yes.check();
    await expect(count).toBeVisible();
    await count.fill("1");
    await no.check();
    await expect(count).toBeHidden();
    await yes.check();
    await expect(count).toHaveValue("1");
  }
  await checkAccessibility();
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page).toHaveURL(`${path}/dependant-income`);
  await page.goto(`${path}/dependant-details`);
  await expect(
    page.locator('input[name="child-dependants-count"]'),
  ).toHaveValue("1");
  await expect(
    page.locator('input[name="adult-dependants-count"]'),
  ).toBeVisible();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("conditional fields remain available and No answers can be submitted", async ({
    page,
  }) => {
    const caseId = "EL-REVEALS-NO-JS";
    await startFromDetails(page, caseId, 1980);
    await page.locator('input[name="partner"][value="no"]').check();
    await page.locator('input[name="passporting"][value="no"]').check();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(
      page.locator('input[name="child-dependants-count"]'),
    ).toBeVisible();
    await expect(
      page.locator('input[name="adult-dependants-count"]'),
    ).toBeVisible();
    await page.locator('input[name="child-dependants"][value="no"]').check();
    await page.locator('input[name="adult-dependants"][value="no"]').check();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).toHaveURL(new RegExp("/employment-status$", "u"));
  });
});

test("income, outgoings, housing benefit and assets reveal their inputs", async ({
  page,
}) => {
  const caseId = "EL-REVEALS-MEANS";
  const path = `/cases/${caseId}/cfe-eligibility/change`;
  await startFromDetails(page, caseId, 1980);
  await page.locator('input[name="partner"][value="no"]').check();
  await page.locator('input[name="passporting"][value="no"]').check();
  await page.getByRole("button", { name: "Save and continue" }).click();
  await page.locator('input[name="child-dependants"][value="no"]').check();
  await page.locator('input[name="adult-dependants"][value="no"]').check();
  await page.getByRole("button", { name: "Save and continue" }).click();
  await page.getByRole("radio", { name: "Unemployed" }).check();
  await page.getByRole("button", { name: "Save and continue" }).click();
  await singleAnswer(page, "No");

  await expect(page).toHaveURL(`${path}/other-income`);
  const income = page.locator(
    'input[name="friends_or_family_conditional_value"]',
  );
  await expect(income).toBeHidden();
  await page
    .locator('input[name="friends_or_family_relevant"][value="yes"]')
    .check();
  await expect(income).toBeVisible();
  await expect(
    page.locator('input[name="friends_or_family_frequency"][value="monthly"]'),
  ).toBeVisible();
  await income.fill("20");
  await page
    .locator('input[name="friends_or_family_frequency"][value="monthly"]')
    .check();
  for (const no of await page
    .locator('input[type="radio"][value="no"]:visible')
    .all()) {
    if ((await no.getAttribute("name")) !== "friends_or_family_relevant")
      await no.check();
  }
  await page.getByRole("button", { name: "Save and continue" }).click();

  await expect(page).toHaveURL(`${path}/outgoings`);
  await page.goto(`${path}/other-income`);
  await expect(income).toBeVisible();
  await expect(income).toHaveValue("20");
  await page.getByRole("button", { name: "Save and continue" }).click();
  const outgoing = page.locator(
    'input[name="maintenance_payments_conditional_value"]',
  );
  await expect(outgoing).toBeHidden();
  await page
    .locator('input[name="maintenance_payments_relevant"][value="yes"]')
    .check();
  await expect(outgoing).toBeVisible();
  await outgoing.fill("10");
  await page
    .locator('input[name="maintenance_payments_frequency"][value="monthly"]')
    .check();
  for (const no of await page
    .locator('input[type="radio"][value="no"]:visible')
    .all()) {
    if ((await no.getAttribute("name")) !== "maintenance_payments_relevant")
      await no.check();
  }
  await page.getByRole("button", { name: "Save and continue" }).click();
  await singleAnswer(page, "No");

  await expect(page).toHaveURL(`${path}/housing-costs`);
  const benefit = page.locator('input[name="housing_benefit_value"]');
  await expect(benefit).toBeHidden();
  await page
    .locator('input[name="housing_benefit_relevant"][value="yes"]')
    .check();
  await expect(benefit).toBeVisible();
  await page
    .locator('input[name="housing_benefit_relevant"][value="no"]')
    .check();
  await expect(benefit).toBeHidden();
  await page
    .locator('input[name="housing_benefit_relevant"][value="yes"]')
    .check();
  await benefit.fill("20");
  await page
    .locator('input[name="housing_benefit_frequency"][value="monthly"]')
    .check();
  await page.locator('input[name="housing_payments"]').fill("100");
  await page
    .locator('input[name="housing_payments_frequency"][value="monthly"]')
    .check();
  await page.getByRole("button", { name: "Save and continue" }).click();
  await singleAnswer(page, "No");
  await expect(page).toHaveURL(`${path}/assets`);
  for (const kind of ["investments", "valuables"]) {
    const amount = page.locator(`input[name="${kind}"]`);
    await expect(amount).toBeHidden();
    await page.locator(`input[name="${kind}_relevant"][value="yes"]`).check();
    await expect(amount).toBeVisible();
    await page.locator(`input[name="${kind}_relevant"][value="no"]`).check();
    await expect(amount).toBeHidden();
  }
});

for (const partner of ["no", "yes"]) {
  test(`saves the shared ownership percentage with partner ${partner}`, async ({
    page,
  }) => {
    const caseId = `EL-SHARED-OWNERSHIP-${partner}`;
    const path = `/cases/${caseId}/cfe-eligibility/change`;
    await startFromDetails(page, caseId, 1980);
    await page.locator(`input[name="partner"][value="${partner}"]`).check();
    await page.locator('input[name="passporting"][value="yes"]').check();
    await page.getByRole("button", { name: "Save and continue" }).click();
    if (partner === "yes") await singleAnswer(page, "No");
    await expect(page).toHaveURL(`${path}/property`);
    await page
      .getByRole("radio", { name: "Yes, through a shared ownership scheme" })
      .check();
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).toHaveURL(`${path}/property-landlord`);
    await singleAnswer(page, "Yes");
    await expect(page).toHaveURL(`${path}/property-entry`);

    const percentage = page.getByRole("textbox", {
      name: "What percentage of the home do they own?",
      exact: true,
    });
    await page
      .getByRole("textbox", { name: "Home value", exact: true })
      .fill("350000");
    await page
      .getByRole("textbox", {
        name: "How much is left to pay on the mortgage?",
        exact: true,
      })
      .fill("100000");
    await percentage.fill("50");
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page).toHaveURL(`${path}/additional-property`);
    await page.goto(`${path}/property-entry`);
    await expect(percentage).toHaveValue("50");
  });
}

test("additional property mortgage fields reveal independently for repeated rows", async ({
  page,
}) => {
  const caseId = "EL-REVEALS-PROPERTY";
  const path = `/cases/${caseId}/cfe-eligibility/change`;
  await startFromDetails(page, caseId, 1980);
  await page.locator('input[name="partner"][value="no"]').check();
  await page.locator('input[name="passporting"][value="yes"]').check();
  await page.getByRole("button", { name: "Save and continue" }).click();
  await singleAnswer(page, "No");
  await expect(page).toHaveURL(`${path}/additional-property`);
  await page
    .locator('input[name="additional-property-owned"][value="outright"]')
    .check();
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page).toHaveURL(`${path}/additional-property-details`);
  await page.locator('input[name="house_value_0"]').fill("100000");
  await page.locator('input[name="percentage_owned_0"]').fill("100");
  await page
    .getByRole("button", { name: "Add another property, holiday home or land" })
    .click();
  const mortgage = page.locator('input[name="mortgage_1"]');
  await expect(mortgage).toBeHidden();
  await page
    .locator('input[name="inline_owned_with_mortgage_1"][value="yes"]')
    .check();
  await expect(mortgage).toBeVisible();
  await mortgage.fill("20000");
  await page
    .locator('input[name="inline_owned_with_mortgage_1"][value="no"]')
    .check();
  await expect(mortgage).toBeHidden();
  await page
    .locator('input[name="inline_owned_with_mortgage_1"][value="yes"]')
    .check();
  await expect(mortgage).toHaveValue("20000");
  await page.locator('input[name="house_value_1"]').fill("100000");
  await page.locator('input[name="percentage_owned_1"]').fill("100");
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page).toHaveURL(`${path}/assets`);
});

test("partner property and asset fields reveal on Yes", async ({ page }) => {
  const caseId = "EL-REVEALS-PARTNER";
  const path = `/cases/${caseId}/cfe-eligibility/change`;
  await startFromDetails(page, caseId, 1980);
  await page.locator('input[name="partner"][value="yes"]').check();
  await page.locator('input[name="passporting"][value="yes"]').check();
  await page.getByRole("button", { name: "Save and continue" }).click();
  await singleAnswer(page, "No");
  await singleAnswer(page, "No");
  await singleAnswer(page, "No");
  await expect(page).toHaveURL(`${path}/partner-additional-property`);
  await page
    .locator(
      'input[name="partner-additional-property-owned"][value="outright"]',
    )
    .check();
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page).toHaveURL(`${path}/partner-additional-property-details`);
  await page.locator('input[name="house_value_0"]').fill("100000");
  await page.locator('input[name="percentage_owned_0"]').fill("100");
  await page
    .getByRole("button", { name: "Add another property, holiday home or land" })
    .click();
  const mortgage = page.locator('input[name="mortgage_1"]');
  await expect(mortgage).toBeHidden();
  await page
    .locator('input[name="inline_owned_with_mortgage_1"][value="yes"]')
    .check();
  await expect(mortgage).toBeVisible();
  await mortgage.fill("20000");
  await page.locator('input[name="house_value_1"]').fill("100000");
  await page.locator('input[name="percentage_owned_1"]').fill("100");
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page).toHaveURL(`${path}/assets`);
  await page.locator('input[name="amount_0"]').fill("0");
  await page.locator('input[name="investments_relevant"][value="no"]').check();
  await page.locator('input[name="valuables_relevant"][value="no"]').check();
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page).toHaveURL(`${path}/partner-assets`);
  for (const kind of ["investments", "valuables"]) {
    const amount = page.locator(`input[name="partner_${kind}"]`);
    await expect(amount).toBeHidden();
    await page
      .locator(`input[name="partner_${kind}_relevant"][value="yes"]`)
      .check();
    await expect(amount).toBeVisible();
    await page
      .locator(`input[name="partner_${kind}_relevant"][value="no"]`)
      .check();
    await expect(amount).toBeHidden();
  }
});
