import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3002";
// dev সার্ভার প্রতিটা পেজ প্রথমবার খোলার সময় কম্পাইল করে, আর ব্যাকএন্ড (local) একটাই প্রসেস:
// একসাথে অনেক টেস্ট চালালে লাইন পড়ে যায়। তাই dev-এ কম worker ও একটু বেশি অপেক্ষা; Production বিল্ডে পুরো গতি।
const isDevServer = !process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: isDevServer ? 2 : 5,
  timeout: isDevServer ? 60_000 : 30_000,
  expect: { timeout: isDevServer ? 10_000 : 5_000 },
  // dev-এ ভারে কোনো টেস্ট ফেল হলে একবার আবার; রিপোর্টে সেটা আলাদা করে "flaky" দেখায় (লুকায় না)। Production-এ কোনো ছাড় নেই।
  retries: isDevServer ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  // চালু সার্ভার থাকলে সেটাই (dev বা Docker); না থাকলে dev চালু করে
  webServer: process.env.E2E_BASE_URL ? undefined : { command: "npm run dev", url: baseURL, reuseExistingServer: true, timeout: 120_000 },
});
