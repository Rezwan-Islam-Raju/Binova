// Day 1 — Payment methods: Cash, bKash, Nagad, Rocket, Card, Bank — + rename + status toggle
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
      // The submit is also "Add method" — a page-level press would hit the header button
      // (behind the overlay); must press the one inside the dialog.
      // Cash/bKash/Card are seeded at registration — "already exists" is handled by submitDialog
      // (rerun-idempotent)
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
      // If renamed in an earlier run, "from" no longer exists — pass if "to" is present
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
    // exact:true — "Active" as a substring would also match "Inactive"
    await expect(row.getByText("Inactive", { exact: true })).toBeVisible({ timeout: 15_000 });
    // Activate again
    await app.humanClick(row.getByRole("button", { name: `Actions for ${name}` }));
    await app.humanClick(page.getByRole("menuitem", { name: "Activate" }));
    await app.humanPause(1000, 1800);
    await expect(row.getByText("Active", { exact: true })).toBeVisible({ timeout: 15_000 });
  });
});
