import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "*.browser.ts",
  workers: 1,
  retries: 0,
  forbidOnly: !!process.env.CI,
  outputDir: "../.build/site-browser-results",
  use: {
    baseURL: "http://127.0.0.1:4326",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    // Keep Astro in the foreground so Playwright owns server teardown, even
    // in agent environments where Astro otherwise backgrounds itself.
    command: "bun run preview --ignore-lock --host 127.0.0.1 --port 4326",
    url: "http://127.0.0.1:4326",
    reuseExistingServer: false,
  },
});
