import { test, expect } from "../fixtures/index.js";

const scopePath = "/case/ED-0001-0002/scope";
const savedScopePath = "/case/ED-0001-1102/scope";
const categories = [
  "Debt and housing - loss of home",
  "Other housing matters",
  "Education & learning",
];

test.describe("category of law", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(
      `/test-auth/login?next=${encodeURIComponent("/case/ED-0001-0002/client-details")}`,
    );
  });

  test("opens from both client details entry points", async ({ page }) => {
    for (const role of ["button", "link"] as const) {
      const name = role === "button" ? "Continue to scope" : "Scope";
      await page.getByRole(role, { name, exact: true }).click();
      await expect(page).toHaveURL(scopePath);
      await expect(
        page.getByRole("heading", { name: "Category of law", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByText(
          "Select a category of law based on the information the client has given you.",
          { exact: true },
        ),
      ).toBeVisible();
      await page
        .getByRole("link", { name: "Client's details", exact: true })
        .click();
    }
  });

  test("navigates between scope and case history in the shared case layout", async ({
    page,
  }) => {
    await page.goto("/case/ED-0001-0010/case-history");
    await page.getByRole("link", { name: "Scope", exact: true }).click();
    await expect(page).toHaveURL("/case/ED-0001-0010/scope");
    await expect(page.locator(".pageHeaderBanner")).toHaveCount(1);
    await expect(page.locator(".case-homepage-badges")).toContainText(
      "Welsh language",
    );
    await expect(
      page.getByRole("heading", { name: "Category of law", exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Case history", exact: true }).click();
    await expect(page).toHaveURL("/case/ED-0001-0010/case-history");
    await page.getByRole("link", { name: "Scope", exact: true }).click();
    await page
      .getByRole("button", { name: "Continue to financial eligibility" })
      .click();
    await expect(page).toHaveURL("/case/ED-0001-0010/financial-eligibility");
  });

  test("saving case notes does not create a diagnosis", async ({ page }) => {
    await page.goto("/case/ED-0001-1109/scope");
    await page.getByRole("textbox").fill("Scoping notes");
    const responsePromise = page.waitForResponse(
      (response) => response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Save Notes" }).click();
    expect((await responsePromise).ok()).toBe(true);
    await expect(
      page.getByRole("button", { name: "Create scope diagnosis" }),
    ).toBeVisible();
  });

  test("explicitly creates a diagnosis and reloads it without creating another", async ({
    page,
  }, testInfo) => {
    const newScopePath = `/case/ED-0001-${1200 + testInfo.retry}/scope`;
    await page.goto(newScopePath);
    await expect(page.locator("h3 a")).toHaveCount(0);
    await page.getByRole("button", { name: "Create scope diagnosis" }).click();
    await expect(page).toHaveURL(newScopePath);
    await expect(page.locator("h3 a")).toHaveText(categories);
    await expect(
      page.getByRole("button", { name: "Create scope diagnosis" }),
    ).toHaveCount(0);

    const csrfToken = await page.locator('input[name="_csrf"]').inputValue();
    const repeatedSubmission = await page.request.post(newScopePath, {
      form: { _csrf: csrfToken, action: "create-scope-diagnosis" },
    });
    expect(repeatedSubmission.ok()).toBe(true);

    await page.reload();
    await expect(page.locator("h3 a")).toHaveText(categories);
    await expect(
      page.getByRole("button", { name: "Create scope diagnosis" }),
    ).toHaveCount(0);
  });

  test("renders graph labels and formatted guidance safely with keyboard-accessible details", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(savedScopePath);
    await expect(page.locator("h3 a")).toHaveText(categories);
    await expect(page.locator("h3 a p")).toHaveCount(0);
    await expect(
      page.locator(
        "form script, form img, form [onerror], form a[href^='javascript:']",
      ),
    ).toHaveCount(0);

    const details = page.locator("details");
    await expect(details).toHaveCount(2);
    await expect(
      page.getByText("Further guidance about", { exact: false }),
    ).toHaveCount(0);

    for (const guidance of await details.all()) {
      const content = guidance.locator(".govuk-details__text");
      await expect(content).toBeHidden();
      await guidance.locator("summary").focus();
      await page.keyboard.press("Enter");
      await expect(content).toBeVisible();
      await page.keyboard.press("Enter");
      await expect(content).toBeHidden();
    }

    await details.first().locator("summary").click();
    await expect(details.first().locator("p").first()).toHaveText(
      "This category covers the legal area of Debt, and the areas of Housing covering home loss.",
    );
    await expect(details.first().getByRole("listitem")).toHaveText([
      "struggling to manage/pay debt",
      "council tax, housing or mortgage arrears",
    ]);
    await checkAccessibility();
  });

  test("clears the previous case's graph content when the next case has no diagnosis", async ({
    page,
  }) => {
    await page.goto(savedScopePath);
    await expect(page.locator("h3 a")).toHaveText(categories);
    await page.goto(scopePath);
    await expect(page.locator("h3 a")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Create scope diagnosis" }),
    ).toBeVisible();
  });

  test("all category links open the shared placeholder and can return", async ({
    page,
  }) => {
    await page.goto(savedScopePath);
    for (const category of categories) {
      await page.getByRole("link", { name: category, exact: true }).click();
      await expect(page).toHaveURL(`${savedScopePath}/assessment`);
      await expect(page.locator(".pageHeaderBanner")).toHaveCount(1);
      await expect(
        page.getByText(
          "This is a placeholder. Category scoping journeys are not available in this proof of concept.",
          { exact: true },
        ),
      ).toBeVisible();
      await page
        .getByRole("button", { name: "Back to category of law" })
        .click();
      await expect(page).toHaveURL(savedScopePath);
    }
  });

  for (const { caseId, message } of [
    {
      caseId: "ED-0001-1103",
      message: "A scope diagnosis is already in progress",
    },
    {
      caseId: "ED-0001-1104",
      message: "This case already has a completed scope diagnosis",
    },
    {
      caseId: "ED-0001-1105",
      message: "The saved diagnosis uses a different version",
    },
  ]) {
    test(`preserves saved diagnosis state for ${caseId}`, async ({ page }) => {
      await page.goto(`/case/${caseId}/scope`);
      await expect(page.getByText(message, { exact: false })).toBeVisible();
      await expect(page.locator("h3 a")).toHaveCount(0);
      await expect(
        page.getByRole("button", { name: "Create scope diagnosis" }),
      ).toHaveCount(0);
      await expect(
        page.getByRole("heading", { name: "Category of law", exact: true }),
      ).toHaveCount(0);
    });
  }

  test("shows an explicit message when the initial diagnosis has no choices", async ({
    page,
  }) => {
    await page.goto("/case/ED-0001-1108/scope");
    await expect(
      page.getByText(
        "No scoping categories are currently available from CLA backend.",
      ),
    ).toBeVisible();
  });

  test("surfaces diagnosis loading failures instead of displaying a fresh assessment", async ({
    page,
  }) => {
    const response = await page.goto("/case/ED-0001-1106/scope");
    expect(response?.status()).toBe(500);
    await expect(page.locator("h3 a")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Create scope diagnosis" }),
    ).toHaveCount(0);
  });

  test("surfaces diagnosis creation failures without showing categories", async ({
    page,
  }) => {
    await page.goto("/case/ED-0001-1107/scope");
    const responsePromise = page.waitForResponse(
      (response) => response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Create scope diagnosis" }).click();
    expect((await responsePromise).status()).toBe(500);
    await expect(page.locator("h3 a")).toHaveCount(0);
  });
});
