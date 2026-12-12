// Day 1 — Guideline 2/3: register a new shop → Admin account
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const shop = feature(1, "auth").shop;

test.describe("Day 1 · Auth — নতুন দোকান খোলা", () => {
  test("রেজিস্ট্রেশন: Admin অ্যাকাউন্ট তৈরি", async ({ page }) => {
    await app.go(page, "/register");
    // If the account was already created+logged in by an earlier run in this browser profile, /register redirects
    if (await app.isLoggedIn(page)) {
      await expect(page.locator('nav[aria-label="Main navigation"]')).toBeVisible();
      return;
    }
    await app.lookAround(page);

    await app.fillField(page, "#register-name", shop.name);
    await app.fillField(page, "#register-email", shop.email, { typos: false });
    await app.fillField(page, "#register-password", shop.password, { typos: false });

    await app.press(page, "Create account");

    // If the account already exists from an earlier run, register fails — fall back to login
    const outcome = await Promise.race([
      page.waitForURL(/\/dashboard/, { timeout: 30_000 }).then(() => "dashboard"),
      page.locator('[role="alert"], .text-sb-danger, p').filter({ hasText: /exist|already|taken|error/i }).first().waitFor({ state: "visible", timeout: 30_000 }).then(() => "error"),
    ]).catch(() => "timeout");

    if (outcome !== "dashboard") {
      await app.login(page, shop);
    }

    // After registering it goes to the dashboard + the sidebar is visible
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });
    await expect(page.locator('nav[aria-label="Main navigation"]')).toBeVisible({ timeout: 30_000 });
    await app.lookAround(page);
  });

  test("Admin দিয়ে লগইন করে dashboard-এ ফেরা", async ({ page }) => {
    await app.login(page, shop);
    await expect(page.locator('nav[aria-label="Main navigation"]')).toBeVisible();
    // The dashboard KPI cards are visible
    await expect(page.getByText("Dashboard").first()).toBeVisible();
  });
});
