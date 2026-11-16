import { expect, type Page, test } from "@playwright/test";

test.describe("navigation", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opening the menu puts its links next in tab order and Escape returns focus", async ({
    page,
    browserName,
  }) => {
    // WebKit's default keyboard policy uses Option+Tab to include links.
    const tab = browserName === "webkit" ? "Alt+Tab" : "Tab";
    await page.goto("/");
    const toggle = page.locator("#nav-toggle");
    const nav = page.getByRole("navigation", { name: "Primary" });
    await toggle.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press(tab);
    await expect(
      nav.getByRole("link", { name: "Demo", exact: true }),
    ).toBeFocused();
    await page.keyboard.press(`Shift+${tab}`);
    await expect(toggle).toBeFocused();
    await page.keyboard.press(tab);
    await page.keyboard.press("Escape");
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#site-nav")).toHaveJSProperty("inert", true);
    await page.keyboard.press(tab);
    await expect(page.locator("#theme-toggle")).toBeFocused();
  });

  test("leaving navigation closes the panel without pulling focus back", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    const outside = page.getByRole("link", {
      name: "Open separately",
      exact: true,
    });
    await outside.focus();
    await expect(page.locator("#nav-toggle")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await expect(outside).toBeFocused();
  });

  test("breakpoint changes preserve a visible focus target", async ({
    page,
  }) => {
    await page.goto("/");
    const toggle = page.locator("#nav-toggle");
    const demo = page
      .locator("#site-nav")
      .getByRole("link", { name: "Demo", exact: true });
    await toggle.focus();
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(demo).toBeFocused();
    await expect(page.locator("#site-nav")).toHaveJSProperty("inert", false);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  test("navigation remains usable without JavaScript", async ({ browser }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:4326/");
    await expect(page.locator("#nav-toggle")).toBeHidden();
    await expect(
      page
        .getByRole("navigation", { name: "Primary" })
        .getByRole("link", { name: "Docs", exact: true }),
    ).toBeVisible();
    await context.close();
  });
});

// Exercise the marketing shell's real iframe/message boundary without needing
// a WASI build. Runtime and Swift behavior are covered by their native gates.
async function demoPage(page: Page, automatic = false) {
  if (!automatic) {
    await page.addInitScript(() =>
      Reflect.deleteProperty(window, "IntersectionObserver"),
    );
  }
  await page.route("**/webexample/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      headers: {
        "Cross-Origin-Embedder-Policy": "require-corp",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
      body: '<!doctype html><html lang="en"><title>Counter fixture</title><button>Increment</button></html>',
    }),
  );
  await page.goto("/");
}

async function ready(page: Page) {
  await page
    .frameLocator("swift-tui-demo iframe")
    .getByRole("button", { includeHidden: true })
    .evaluate(() => {
      parent.postMessage({ type: "swifttui-demo-ready" }, location.origin);
    });
  await expect(page.locator("swift-tui-demo")).toHaveAttribute(
    "data-state",
    "ready",
  );
}

test("demo focus follows explicit loading and readiness; covered iframe stays unavailable", async ({
  page,
}) => {
  await demoPage(page);
  const frame = page.locator("swift-tui-demo iframe");
  await expect(frame).toBeHidden();
  await page.getByRole("button", { name: "Load live counter" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-state-view="loading"]')).toBeFocused();
  await expect(frame).toBeHidden();
  await expect(frame).toHaveJSProperty("inert", true);
  // A message from the parent window is not a readiness receipt from the frame.
  await page.evaluate(() =>
    window.postMessage({ type: "swifttui-demo-ready" }, location.origin),
  );
  await expect(frame).toBeHidden();
  await ready(page);
  await expect(frame).toBeVisible();
  await expect(frame).toHaveJSProperty("inert", false);
  await expect(frame).toBeFocused();
});

test("late demo readiness does not steal focus after a user leaves loading", async ({
  page,
}) => {
  await demoPage(page);
  await page.getByRole("button", { name: "Load live counter" }).click();
  const outside = page.getByRole("link", {
    name: "Open separately",
    exact: true,
  });
  await outside.focus();
  await ready(page);
  await expect(outside).toBeFocused();
});

test("automatic demo startup does not take focus", async ({ page }) => {
  await demoPage(page, true);
  const outside = page.getByRole("link", {
    name: "Open separately",
    exact: true,
  });
  await outside.focus();
  await page.locator("swift-tui-demo").scrollIntoViewIfNeeded();
  await expect(page.locator("swift-tui-demo")).toHaveAttribute(
    "data-state",
    "loading",
  );
  await ready(page);
  await expect(outside).toBeFocused();
});

test("timeout moves owned focus to Retry and retry returns to loading", async ({
  page,
}) => {
  await page.clock.install();
  await demoPage(page);
  await page.getByRole("button", { name: "Load live counter" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-state-view="loading"]')).toBeFocused();
  await page.clock.fastForward(25_001);
  await expect(
    page.getByRole("button", { name: "Retry", exact: true }),
  ).toBeFocused();
  await expect(page.locator("swift-tui-demo iframe")).toBeHidden();
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-state-view="loading"]')).toBeFocused();
  await ready(page);
  await expect(page.locator("swift-tui-demo iframe")).toBeFocused();
});
