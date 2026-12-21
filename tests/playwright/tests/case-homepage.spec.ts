import { test, expect } from "../fixtures/index.js";
import { formatLongFormDate } from "#src/scripts/helpers/dateFormatter.js";
import { eventLogs } from "../factories/handlers/data/eventLogs.js";
import { CASE_HOMEPAGE_MAXIMUM_EVENT_LOGS } from "#src/constants.js";

const TEST_AUTH_NEXT_PATH = "/case/ED-0001-0002/client-details";
const expectedEventLogs = eventLogs.slice(0, 10).map((event) => ({
  title: event.description,
  author: `by ${event.created_by}`,
  date: formatLongFormDate(event.created),
}));

test.describe("case home page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(
      `/test-auth/login?next=${encodeURIComponent(TEST_AUTH_NEXT_PATH)}`,
    );
  });

  test("interruption card displays case reference", async ({ pages }) => {
    const { caseHomePageDetails } = pages;

    await expect(caseHomePageDetails.caseReference).toHaveText("ED-0001-0002");
  });

  test("shows action buttons", async ({ pages }) => {
    const { caseHomePageDetails } = pages;

    await expect(caseHomePageDetails.manageCaseButton).toBeVisible();
    await expect(caseHomePageDetails.arrangeCallbackButton).toBeVisible();
    await expect(caseHomePageDetails.signpostButton).toBeVisible();
  });

  for (const section of [
    "client-details",
    "scope",
    "financial-eligibility",
    "diversity",
    "refer",
    "case-history",
  ]) {
    test(`shows the case banner on ${section}`, async ({ page, pages }) => {
      await page.goto(`/case/ED-0001-0010/${section}`);

      const { caseHomePageDetails } = pages;
      await expect(caseHomePageDetails.pageHeaderBanner).toHaveCount(1);
      await expect(caseHomePageDetails.caseName).toHaveText(
        "<em>Jane & Doe</em>",
      );
      await expect(caseHomePageDetails.caseName.locator("em")).toHaveCount(0);
      await expect(caseHomePageDetails.caseReference).toHaveText(
        "ED-0001-0010",
      );
      await expect(caseHomePageDetails.manageCaseButton).toBeVisible();
      await expect(caseHomePageDetails.arrangeCallbackButton).toBeVisible();
      await expect(caseHomePageDetails.signpostButton).toBeVisible();
      await expect(page.locator("form .pageHeaderBanner")).toHaveCount(0);
    });
  }

  test("shows all case section tabs", async ({ pages }) => {
    const { caseHomePageDetails } = pages;

    await expect(caseHomePageDetails.caseSectionTabs).toHaveText([
      "Client's details",
      "Scope",
      "Financial eligibility",
      "Diversity",
      "Referral",
      "Case history",
    ]);
  });

  test("navigates between case sections and marks the active tab", async ({
    page,
    pages,
  }) => {
    const { caseHomePageDetails } = pages;
    const sections = [
      { name: "Client's details", path: "client-details" },
      { name: "Scope", path: "scope" },
      { name: "Financial eligibility", path: "financial-eligibility" },
      { name: "Diversity", path: "diversity" },
      { name: "Referral", path: "refer" },
      { name: "Case history", path: "case-history" },
    ];

    for (const section of sections) {
      const tab = caseHomePageDetails.caseSectionNavigation.getByRole("link", {
        name: section.name,
        exact: true,
      });

      await tab.click();
      await expect(page).toHaveURL(
        new RegExp(`/case/ED-0001-0002/${section.path}$`),
      );
      await expect(caseHomePageDetails.activeCaseSection).toHaveText(
        section.name,
      );
    }
  });

  test("shows client personal details section", async ({ pages }) => {
    const page = pages.caseHomePageDetails;
    await page.goto();
    const summaryList = await page.getSummaryListTable("Client details");
    expect(summaryList).toEqual({
      title: "Client details",
      Name: "Jane Doe",
      "Date of birth": "10 October 1988",
      "Email address": "jane.doe@example.com",
      "Phone number": "01234 567890",
      "Safe to call?": "Yes",
      "Withheld numbers accepted?": "XXXXX TBD",
      Address: "102 Petty France, SW1H 9AJ",
    });
  });

  for (const section of [
    "client-details",
    "scope",
    "financial-eligibility",
    "diversity",
    "refer",
    "case-history",
  ]) {
    test(`shows support and language badges on ${section}`, async ({
      page,
      pages,
    }) => {
      await page.goto(`/case/ED-0001-0010/${section}`);

      const badges = pages.caseHomePageDetails.supportBadges;

      await expect(badges).toHaveText([
        "Support needs",
        "Interpreter needed",
        "Welsh language",
      ]);

      for (const badge of await badges.all()) {
        await expect(badge).toBeVisible();
      }
    });
  }

  test("shows third party section", async ({ pages }) => {
    const { caseHomePageDetails } = pages;
    await caseHomePageDetails.goto();
    await expect(caseHomePageDetails.thirdPartySection).toBeVisible();
  });

  test("shows event logs", async ({ pages }) => {
    const { caseHomePageDetails } = pages;
    await caseHomePageDetails.goto();
    const logs = await caseHomePageDetails.getEventLogs();
    expect(logs).toEqual(
      expectedEventLogs.slice(0, CASE_HOMEPAGE_MAXIMUM_EVENT_LOGS),
    );
  });

  test("shows suspended case notification", async ({ pages }) => {
    const { caseHomePageDetails } = pages;
    await caseHomePageDetails.goto("case/SUSPEND-CASE-0001/client-details");
    const locator = await caseHomePageDetails.getSuspendedCaseNotification();
    expect(await locator.count()).toBe(1);
    await expect(
      locator.getByRole("heading", { name: "Case status: interrupted" }),
    ).toBeVisible();
    await expect(locator.locator(".case-suspension-date")).toHaveText(
      /^14 January 2026 at 9:00$/,
    );
  });

  test("does not show suspended case notification", async ({ pages }) => {
    const { caseHomePageDetails } = pages;
    await caseHomePageDetails.goto("case/SUSPEND-CASE-0002/client-details");
    const locator = await caseHomePageDetails.getSuspendedCaseNotification();
    expect(await locator.count()).toBe(0);
  });
});
