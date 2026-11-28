import { expect, type Page, test } from "@playwright/test";

test.describe("navigation", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the skip link and primary links work on narrow screens", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Skip to content" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();

    const nav = page.getByRole("navigation", { name: "Primary" });
    await nav.getByRole("link", { name: "Documentation" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Documentation",
    );
    await expect(
      nav.getByRole("link", { name: "Documentation" }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      page
        .getByRole("navigation", { name: "API reference" })
        .getByRole("link", { name: "SwiftTUI Charts", exact: true }),
    ).toHaveAttribute("href", "/docs/charts/documentation/swifttuicharts");

    await page.getByText("Browse guide topics", { exact: true }).focus();
    await page.keyboard.press("Enter");
    await page
      .getByRole("navigation", { name: "Guide topics" })
      .getByRole("link", { name: "Charts and dashboards" })
      .focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("heading", { name: "Charts and dashboards" }),
    ).toBeFocused();
    await expect(
      page.getByRole("link", { name: "Building Dashboards" }),
    ).toHaveAttribute(
      "href",
      "/docs/charts/documentation/swifttuicharts/building-dashboards",
    );
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });
    test("primary links, the update archive, and paging work without scripts", async ({
      page,
    }) => {
      await page.goto("/");
      const nav = page.getByRole("navigation", { name: "Primary" });
      await expect(
        nav.getByRole("link", { name: "GitHub", exact: true }),
      ).toBeVisible();
      await expect(nav.getByRole("link", { name: "Discord" })).toBeVisible();
      await page.getByRole("link", { name: "Updates" }).click();
      await expect(page.getByRole("link", { name: "Updates" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      const article = page.getByRole("article");
      const heading = article.getByRole("heading", { level: 1 });
      const latestTitle = await heading.innerText();
      const latestBody = await article.locator(".prose").innerText();
      expect(latestBody.length).toBeGreaterThan(0);
      await expect(article.locator('[rel="next"]')).toHaveCount(0);

      const archive = page.getByRole("navigation", { name: "Update archive" });
      await archive.locator("summary").focus();
      await page.keyboard.press("Enter");
      const entries = archive.getByRole("listitem").getByRole("link");
      await expect(entries.first()).toHaveAttribute("aria-current", "page");
      const olderURL = await entries
        .nth(1)
        .evaluate((a: HTMLAnchorElement) => a.href);
      await entries.nth(1).click();
      await expect(page).toHaveURL(olderURL);
      await expect(heading).not.toHaveText(latestTitle);

      await article.getByRole("link", { name: /^Next update/ }).click();
      await expect(heading).toHaveText(latestTitle);
      await expect(article.locator(".prose")).toHaveText(latestBody, {
        useInnerText: true,
      });
      await article.getByRole("link", { name: /^Previous update/ }).click();
      await expect(page).toHaveURL(olderURL);
    });
  });
});

test("the footer links to optional.dev and ends a short page at the viewport edge", async ({
  page,
}) => {
  for (const path of ["/", "/guides/", "/updates/"]) {
    await page.goto(path);
    await expect(
      page.getByRole("contentinfo").getByRole("link", { name: "optional.dev" }),
    ).toHaveAttribute("href", "https://optional.dev/");
  }

  // A short post fills the space between the header and the footer.
  await page.setViewportSize({ width: 1440, height: 2400 });
  await page.goto("/updates/swifttui-0-18-2/");
  const footer = await page.getByRole("contentinfo").boundingBox();
  if (!footer) throw new Error("The footer is missing");
  expect(footer.y + footer.height).toBeCloseTo(2400, 0);
});

test("the toolbar and masthead follow system theme changes on the open page", async ({
  page,
}) => {
  const toolbar = page.getByRole("banner");
  const hero = page.locator(".masthead");
  const heading = hero.getByRole("heading", { level: 1 });
  const accent = heading.locator("span");
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");

  const lightHero = await hero.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  const lightAccent = await accent.evaluate((el) => getComputedStyle(el).color);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    const pageColors = await page.locator("body").evaluate((el) => ({
      ground: getComputedStyle(el).backgroundColor,
      ink: getComputedStyle(el).color,
    }));
    await expect(toolbar).toHaveCSS("background-color", pageColors.ground);
    await expect(
      toolbar.getByRole("link", { name: "Documentation" }),
    ).toHaveCSS("color", pageColors.ink);
    await expect(heading).toHaveCSS("color", pageColors.ink);
  }
  await expect(hero).not.toHaveCSS("background-color", lightHero);
  await expect(accent).not.toHaveCSS("color", lightAccent);
});

test("the hero logo shrinks into the toolbar and returns on reverse scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const hero = page.locator(".hero-logo");
  const mark = page.locator(".home-toolbar .mark");
  const slot = page.locator(".brand-slot");
  await expect(hero).toBeHidden();
  const origin = await hero.evaluate((el) => {
    const { y, width } = el.getBoundingClientRect();
    return { y, width };
  });
  const target = await slot.boundingBox();
  if (!target) throw new Error("The toolbar logo slot is missing");
  const travel = origin.y - target.y;

  await expect
    .poll(async () => (await mark.boundingBox())?.width)
    .toBeCloseTo(origin.width, 0);
  await page.evaluate((y) => scrollTo(0, y), travel / 2);
  await expect
    .poll(async () => {
      const box = await mark.boundingBox();
      return (
        box !== null && box.width > target.width && box.width < origin.width
      );
    })
    .toBe(true);
  await page.evaluate((y) => scrollTo(0, y), travel + 1);
  await expect.poll(() => mark.boundingBox()).toEqual(target);
  await page.evaluate(() => scrollTo(0, 0));
  await expect
    .poll(async () => (await mark.boundingBox())?.y)
    .toBeCloseTo(origin.y, 0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(hero).toBeVisible();
  await expect.poll(() => mark.boundingBox()).toEqual(target);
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
