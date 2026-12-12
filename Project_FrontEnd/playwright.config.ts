import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3002";
// The dev server compiles on first open of each page, and the backend (local) is a single process:
// running many tests at once backs up the line. So fewer workers and a bit more patience in dev; full speed on a production build.
const isDevServer = !process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: isDevServer ? 2 : 5,
  timeout: isDevServer ? 60_000 : 30_000,
  expect: { timeout: isDevServer ? 10_000 : 5_000 },
  // In dev, if a test under load fails once, retry once; it shows separately as "flaky" in the report (not hidden). No leniency in production.
  retries: isDevServer ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  // Use an already-running server if present (dev or Docker); otherwise start dev
  webServer: process.env.E2E_BASE_URL ? undefined : { command: "npm run dev", url: baseURL, reuseExistingServer: true, timeout: 120_000 },
});
