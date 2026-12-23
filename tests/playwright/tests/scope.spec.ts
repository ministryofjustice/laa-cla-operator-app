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
        page
          .getByRole("heading", { name: "Category of law", exact: true })
          .first(),
      ).toBeVisible();
      await expect(
        page.getByText(
          "Select a category of law based on the information the client has given you.",
          { exact: true },
        ),
      ).toBeVisible();
      await expect(page.locator("h3 button")).toHaveText(categories);
      await expect(
        page.getByRole("button", { name: "Create scope diagnosis" }),
      ).toHaveCount(0);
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
      page
        .getByRole("heading", { name: "Category of law", exact: true })
        .first(),
    ).toBeVisible();
    await page.getByRole("link", { name: "Case history", exact: true }).click();
    await expect(page).toHaveURL("/case/ED-0001-0010/case-history");
    await page.getByRole("link", { name: "Scope", exact: true }).click();
    await page
      .getByRole("button", { name: "Continue to financial eligibility" })
      .click();
    await expect(page).toHaveURL("/case/ED-0001-0010/financial-eligibility");
  });

  test("saving case notes retains the category selection", async ({ page }) => {
    await page.goto("/case/ED-0001-1109/scope");
    await page.getByRole("textbox").fill("Scoping notes");
    const responsePromise = page.waitForResponse(
      (response) => response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Save Notes" }).click();
    expect((await responsePromise).ok()).toBe(true);
    await expect(page.locator("h3 button")).toHaveText(categories);
  });

  test("creates a diagnosis on entry and reloads it without creating another", async ({
    page,
  }, testInfo) => {
    const newScopePath = `/case/ED-0001-${1200 + testInfo.retry}/scope`;
    await page.goto(newScopePath);
    await expect(page.locator("h3 button")).toHaveText(categories);
    await expect(
      page.getByRole("button", { name: "Create scope diagnosis" }),
    ).toHaveCount(0);

    await page.reload();
    await expect(page.locator("h3 button")).toHaveText(categories);
    await expect(
      page.getByRole("button", { name: "Create scope diagnosis" }),
    ).toHaveCount(0);
  });

  test("renders graph labels and formatted guidance safely with keyboard-accessible details", async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto(savedScopePath);
    await expect(page.locator("h3 button")).toHaveText(categories);
    await expect(page.locator("h3 button p")).toHaveCount(0);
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

  test("loads categories for a different case with no diagnosis", async ({
    page,
  }) => {
    await page.goto(savedScopePath);
    await expect(page.locator("h3 button")).toHaveText(categories);
    await page.goto("/case/ED-0001-1210/scope");
    await expect(page.locator("h3 button")).toHaveText(categories);
  });

  test("styles category choices consistently with or without guidance", async ({
    page,
  }) => {
    await page.goto(savedScopePath);
    const buttons = page.locator("h3 button");
    await expect(buttons).toHaveText(categories);
    const referenceLink = page.getByRole("link", {
      name: "Client's details",
      exact: true,
    });
    const expectedColor = await referenceLink.evaluate(
      (element) => getComputedStyle(element).color,
    );
    for (const button of await buttons.all()) {
      await expect(button).toHaveCSS("color", expectedColor);
    }

    const firstDetails = page.locator("details").first();
    const firstEnd = await firstDetails.boundingBox();
    const second = await page
      .getByRole("heading", { name: categories[1] })
      .boundingBox();
    const third = await page
      .getByRole("heading", { name: categories[2] })
      .boundingBox();
    expect(firstEnd).not.toBeNull();
    expect(second).not.toBeNull();
    expect(third).not.toBeNull();
    if (firstEnd && second && third) {
      const gapAfterGuidance = second.y - (firstEnd.y + firstEnd.height);
      const gapWithoutGuidance = third.y - (second.y + second.height);
      expect(Math.abs(gapAfterGuidance - gapWithoutGuidance)).toBeLessThan(1);
    }

    await buttons.first().hover();
    const hoverColor = await buttons
      .first()
      .evaluate((element) => getComputedStyle(element).color);
    await referenceLink.hover();
    await expect(referenceLink).toHaveCSS("color", hoverColor);

    await buttons.first().focus();
    const focusedColor = await buttons
      .first()
      .evaluate((element) => getComputedStyle(element).color);
    const focusedBackground = await buttons
      .first()
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    await referenceLink.focus();
    await expect(referenceLink).toHaveCSS("color", focusedColor);
    await expect(referenceLink).toHaveCSS(
      "background-color",
      focusedBackground,
    );
  });

  test("selects a category and can return to category selection", async ({
    page,
  }) => {
    await page.goto("/case/ED-0001-1211/scope");
    await page
      .getByRole("button", { name: categories[0], exact: true })
      .focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText("Does the client need help?")).toBeVisible();
    await expect(page.getByRole("radio", { name: "Yes" })).toBeVisible();
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await expect(page.locator("h3 button")).toHaveText(categories);
  });

  test("retains an in-progress diagnosis and continues its questions", async ({
    page,
  }) => {
    await page.goto("/case/ED-0001-1103/scope");
    await expect(page.getByText(categories[0], { exact: true })).toBeVisible();
    await expect(page.getByText("Does the client need help?")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("radio", { name: "Yes" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "New scope diagnosis" }),
    ).toHaveCount(0);
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(
      page.getByText("Select an answer", { exact: false }),
    ).toBeVisible();
    await page.getByRole("radio", { name: "Yes" }).check();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("Scope result: In scope")).toBeVisible();
  });

  test("retains a completed diagnosis until a new one is requested", async ({
    page,
  }) => {
    await page.goto("/case/ED-0001-1104/client-details");
    await page.getByRole("button", { name: "Continue to scope" }).click();
    await expect(page.getByText("In scope", { exact: true })).toBeVisible();
    await expect(page.getByText("Category of law: Debt")).toBeVisible();
    await expect(page.getByText("Scope result: In scope")).toBeVisible();
    await page.getByRole("link", { name: "Client's details" }).click();
    await page.getByRole("link", { name: "Scope", exact: true }).click();
    await expect(page.getByText("Scope result: In scope")).toBeVisible();
    await page.getByRole("button", { name: "New scope diagnosis" }).click();
    await expect(page).toHaveURL("/case/ED-0001-1104/scope");
    await expect(page.locator("h3 button")).toHaveText(categories);
  });

  test("preserves a version-conflicted diagnosis and offers a new diagnosis", async ({
    page,
  }) => {
    await page.goto("/case/ED-0001-1105/scope");
    await expect(
      page.getByText("This scope diagnosis uses a different version", {
        exact: false,
      }),
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("button", { name: "New scope diagnosis" }),
    ).toBeVisible();
    await expect(page.locator("h3 button")).toHaveCount(0);
  });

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
    await expect(page.locator("h3 button")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Create scope diagnosis" }),
    ).toHaveCount(0);
  });

  test("surfaces diagnosis creation failures without showing categories", async ({
    page,
  }) => {
    const response = await page.goto("/case/ED-0001-1107/scope");
    expect(response?.status()).toBe(500);
    await expect(page.locator("h3 button")).toHaveCount(0);
  });

  test("surfaces diagnosis deletion failures without showing categories", async ({
    page,
  }) => {
    await page.goto("/case/ED-0001-1110/scope");
    const responsePromise = page.waitForResponse(
      (response) => response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "New scope diagnosis" }).click();
    expect((await responsePromise).status()).toBe(500);
    await page.goto("/case/ED-0001-1110/scope");
    await expect(page.getByText("Scope result: In scope")).toBeVisible();
  });
});
