// Day 3 — Guideline 3: 10 customers (create + edit + delete)
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const data = feature(3, "customers");
const customers = data.customers;

// Wait for the customer list to load: the table (if there is data) or "No customers yet" (empty)
async function waitForCustomerList(page) {
  await expect(
    page.locator("table").first().or(page.getByText("No customers yet")),
  ).toBeVisible({ timeout: 15_000 });
}

test.describe("Day 3 · Customers", () => {
  test.beforeAll(async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/customers");
  });

  // Records with delete:true must also be created first — the delete test removes them (like products)
  for (const c of customers) {
    test(`কাস্টমার: ${c.name}`, async ({ page }) => {
      await app.ensureAdmin(page, admin);
      await app.go(page, "/customers");
      await waitForCustomerList(page);
      // Skip if the name is already in the list — no duplicate on rerun (like products)
      if (await page.getByText(c.name, { exact: true }).count()) return;
      await app.press(page, "Add customer");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await app.fillField(page, "#customer-name", c.name);
      if (c.phone) await app.fillField(page, "#customer-phone", c.phone, { typos: false });
      await app.lookAround(page);
      await app.submitDialog(page, dialog, "Create customer");
      await expect(dialog).toBeHidden({ timeout: 20_000 });
      await expect(page.getByText(c.name, { exact: true }).first()).toBeVisible({ timeout: 15_000 });
    });
  }

  test("কাস্টমার এডিট (phone)", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/customers");
    const { name, phone } = data.edit;
    const row = page.locator("tr", { hasText: name }).first();
    await app.humanClick(row.getByRole("button", { name: `Actions for ${name}` }));
    await app.humanClick(page.getByRole("menuitem", { name: "Edit" }));
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await app.fillField(page, "#customer-phone", phone, { replace: true, typos: false });
    await app.press(page, "Save customer");
    await expect(dialog).toBeHidden({ timeout: 20_000 });
  });

  test("কাস্টমার ডিলিট", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    const doomed = customers.find((c) => c.delete);
    await app.go(page, "/customers");
    await waitForCustomerList(page);
    const row = page.locator("tr", { hasText: doomed.name }).first();
    if (!(await row.count())) return; // already deleted in an earlier run
    await app.humanClick(row.getByRole("button", { name: `Actions for ${doomed.name}` }));
    await app.humanClick(page.getByRole("menuitem", { name: "Delete" }));
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await app.press(page, "Delete");
    await expect(dialog).toBeHidden({ timeout: 20_000 });
    await expect(page.getByText(doomed.name, { exact: true })).toHaveCount(0, { timeout: 15_000 });
  });
});
