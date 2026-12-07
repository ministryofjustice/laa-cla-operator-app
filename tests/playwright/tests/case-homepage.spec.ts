import { test, expect } from "../fixtures/index.js";
import { formatLongFormDate } from "#src/scripts/helpers/dateFormatter.js";
import { eventLogs } from "../factories/handlers/data/eventLogs.js";

const TEST_AUTH_NEXT_PATH = "/case/ED-0001-0002/case-homepage";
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

  test("shows all case section tabs", async ({ pages }) => {
    const { caseHomePageDetails } = pages;

    await expect(caseHomePageDetails.caseSectionTabs).toHaveText([
      "Client's details",
      "Scope",
      "Financial eligibility",
      "Diversity",
      "Refer",
      "Case history",
    ]);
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
      "Safe to call?": "XXXXX TBD",
      "Withheld numbers accepted?": "XXXXX TBD",
      Address: "102 Petty France, SW1H 9AJ",
    });
  });

  test("shows third party section", async ({ pages }) => {
    const { caseHomePageDetails } = pages;
    await caseHomePageDetails.goto();
    await expect(caseHomePageDetails.thirdPartySection).toBeVisible();
  });

  test("shows event logs", async ({ pages }) => {
    const { caseHomePageDetails } = pages;
    await caseHomePageDetails.goto();
    const logs = await caseHomePageDetails.getEventLogs();
    expect(logs).toEqual(expectedEventLogs);
  });
});
