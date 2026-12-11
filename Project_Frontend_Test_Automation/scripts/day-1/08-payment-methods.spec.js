// Day 1 — পেমেন্ট মেথড: Cash, bKash, Nagad, Rocket, Card, Bank — + rename + status টগল
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const data = feature(1, "payment-methods");

async function rowFor(page, name) {
  return page.locator("li", { hasText: name }).filter({ has: page.getByRole("button", { name: /Actions for/ }) }).first();
}

test.describe("Day 1 · Payment methods", () => {
  test.beforeAll(async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/settings/payment-methods");
  });

  for (const name of data.methods) {
    test(`পেমেন্ট মেথড: ${name}`, async ({ page }) => {
      await app.ensureAdmin(page, admin);
      await app.go(page, "/settings/payment-methods");
      await app.press(page, "Add method");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await app.fillField(page, "#pm-name", name);
      // submit-ও "Add method" — page-level press হলে header বাটন (overlay-এর
      // পেছনে) catch করে; dialog-এর ভেতরেরটাই চাপতে হবে।
      // Cash/bKash/Card রেজিস্ট্রেশনে seeded — "already exists" হলে submitDialog
      // সেটা handle করে (rerun-idempotent)
      await app.submitDialog(page, dialog, "Add method");
      await expect(page.getByText(name, { exact: true }).first()).toBeVisible({ timeout: 15_000 });
    });
  }

  test("মেথড rename", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/settings/payment-methods");
    const { from, to } = data.edits.rename;
    const row = await rowFor(page, from);
    if (!(await row.count())) {
      // আগের রানে rename হয়ে গেলে from আর নেই — to থাকলেই pass
      await expect(page.getByText(to, { exact: true }).first()).toBeVisible({ timeout: 15_000 });
      return;
    }
    await app.humanClick(row.getByRole("button", { name: `Actions for ${from}` }));
    await app.humanClick(page.getByRole("menuitem", { name: "Rename" }));
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await app.fillField(page, "#pm-name", to, { replace: true });
    await app.press(page, "Save method");
    await expect(dialog).toBeHidden({ timeout: 20_000 });
    await expect(page.getByText(to, { exact: true }).first()).toBeVisible({ timeout: 15_000 });
  });

  test("মেথড status টগল: deactivate → activate", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/settings/payment-methods");
    const name = data.edits.toggle.name;
    const row = await rowFor(page, name);
    // Deactivate
    await app.humanClick(row.getByRole("button", { name: `Actions for ${name}` }));
    await app.humanClick(page.getByRole("menuitem", { name: "Deactivate" }));
    await app.humanPause(1000, 1800);
    // exact:true — "Active" substring "Inactive"-কেও match করে দিত
    await expect(row.getByText("Inactive", { exact: true })).toBeVisible({ timeout: 15_000 });
    // Activate again
    await app.humanClick(row.getByRole("button", { name: `Actions for ${name}` }));
    await app.humanClick(page.getByRole("menuitem", { name: "Activate" }));
    await app.humanPause(1000, 1800);
    await expect(row.getByText("Active", { exact: true })).toBeVisible({ timeout: 15_000 });
  });
});
