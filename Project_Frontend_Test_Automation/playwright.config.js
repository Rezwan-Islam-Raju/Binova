// Guideline 1: Playwright + Chromium, headless: false
// Guideline 7: a single Chromium window — the real browser stays open via CDP (.state/chrome-profile),
// not closed even at end of day; this config's `page` fixture (scripts/lib/browser.js) reuses that same window.
const { defineConfig } = require("@playwright/test");

const baseURL = process.env.E2E_BASE_URL || "http://localhost:3002";

module.exports = defineConfig({
  testDir: "scripts",
  testMatch: "**/*.spec.js",
  // Guideline 7: all tests run one after another in the same tab of the same window
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  timeout: 10 * 60 * 1000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  use: {
    baseURL,
    headless: false,
    browserName: "chromium",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  // Start the frontend dev server if it is not already running
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm --prefix ../Project_FrontEnd run dev",
        url: baseURL,
        reuseExistingServer: true,
        timeout: 180_000,
      },
});
