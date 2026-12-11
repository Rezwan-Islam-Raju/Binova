// Day 3 — গাইডলাইন ৩: ১০জন কাস্টমার (তৈরি + এডিট + ডিলিট)
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const data = feature(3, "customers");
const customers = data.customers;

// লিস্ট লোড হওয়া পর্যন্ত অপেক্ষা: টেবিল (ডেটা থাকলে) না "No customers yet" (খালি)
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

  // delete:true রেকর্ডও আগে তৈরি করতে হবে — ডিলিট test-এ সেটা মুছবে (products-এর মতো)
  for (const c of customers) {
    test(`কাস্টমার: ${c.name}`, async ({ page }) => {
      await app.ensureAdmin(page, admin);
      await app.go(page, "/customers");
      await waitForCustomerList(page);
      // নাম আগে থেকে লিস্টে থাকলে skip — রি-রানে duplicate তৈরি হবে না (products-এর মতো)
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
    if (!(await row.count())) return; // আগের রানে মুছে গেছে
    await app.humanClick(row.getByRole("button", { name: `Actions for ${doomed.name}` }));
    await app.humanClick(page.getByRole("menuitem", { name: "Delete" }));
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await app.press(page, "Delete");
    await expect(dialog).toBeHidden({ timeout: 20_000 });
    await expect(page.getByText(doomed.name, { exact: true })).toHaveCount(0, { timeout: 15_000 });
  });
});
