// গাইডলাইন ১: Playwright + Chromium, headless: false
// গাইডলাইন ৭: একটাই Chromium জানালা — আসল ব্রাউজার CDP দিয়ে চালু থাকে (.state/chrome-profile),
// দিন শেষ হলেও বন্ধ হয় না; এই কনফিগের `page` ফিক্সচার scripts/lib/browser.js থেকে সেই জানালটাই দেয়।
const { defineConfig } = require("@playwright/test");

const baseURL = process.env.E2E_BASE_URL || "http://localhost:3002";

module.exports = defineConfig({
  testDir: "scripts",
  testMatch: "**/*.spec.js",
  // গাইডলাইন ৭: সব টেস্ট একটাই জানালার একই ট্যাবে, একটার পর একটা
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
  // ফ্রন্টএন্ড dev সার্ভার চালু না থাকলে চালু করে দেয়
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm --prefix ../Project_FrontEnd run dev",
        url: baseURL,
        reuseExistingServer: true,
        timeout: 180_000,
      },
});
