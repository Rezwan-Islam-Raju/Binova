// Day 1 — গাইডলাইন ২/৩: নতুন দোকান রেজিস্টার → Admin অ্যাকাউন্ট
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const shop = feature(1, "auth").shop;

test.describe("Day 1 · Auth — নতুন দোকান খোলা", () => {
  test("রেজিস্ট্রেশন: Admin অ্যাকাউন্ট তৈরি", async ({ page }) => {
    await app.go(page, "/register");
    // আগের রানে অ্যাকাউন্ট+bROWSER PROFILESে তৈরি+লগইন হয়ে থাকলে /register রিডাইরেক্ট হয়
    if (await app.isLoggedIn(page)) {
      await expect(page.locator('nav[aria-label="Main navigation"]')).toBeVisible();
      return;
    }
    await app.lookAround(page);

    await app.fillField(page, "#register-name", shop.name);
    await app.fillField(page, "#register-email", shop.email, { typos: false });
    await app.fillField(page, "#register-password", shop.password, { typos: false });

    await app.press(page, "Create account");

    // আগের রানে অ্যাকাউন্ট তৈরি হয়ে থাকলে register fail করে — তখন login-এ fallback
    const outcome = await Promise.race([
      page.waitForURL(/\/dashboard/, { timeout: 30_000 }).then(() => "dashboard"),
      page.locator('[role="alert"], .text-sb-danger, p').filter({ hasText: /exist|already|taken|error/i }).first().waitFor({ state: "visible", timeout: 30_000 }).then(() => "error"),
    ]).catch(() => "timeout");

    if (outcome !== "dashboard") {
      await app.login(page, shop);
    }

    // রেজিস্ট্রেশনের পর ড্যাশবোর্ডে চলে যায় + sidebar দেখা যায়
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });
    await expect(page.locator('nav[aria-label="Main navigation"]')).toBeVisible({ timeout: 30_000 });
    await app.lookAround(page);
  });

  test("Admin দিয়ে লগইন করে dashboard-এ ফেরা", async ({ page }) => {
    await app.login(page, shop);
    await expect(page.locator('nav[aria-label="Main navigation"]')).toBeVisible();
    // ড্যাশবোর্ডের KPI কার্ডগুলো দেখা যাচ্ছে
    await expect(page.getByText("Dashboard").first()).toBeVisible();
  });
});
