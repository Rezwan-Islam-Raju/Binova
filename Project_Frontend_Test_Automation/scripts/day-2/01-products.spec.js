// Day 2 — গাইডলাইন ৩: প্রোডাক্ট তৈরি → এডিট → ডিলিট
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const data = feature(2, "products");

async function selectByLabel(page, selectId, label) {
  // option-গুলোর value=ID, text=name — humanSelect এখন {label} সাপোর্ট করে
  await app.humanSelect(page.locator(selectId), { label });
}

// লিস্ট লোড হওয়া পর্যন্ত অপেক্ষা: টেবিল (ডেটা থাকলে) না "No products yet" (খালি)
async function waitForProductList(page) {
  await expect(
    page.locator("table").first().or(page.getByText("No products yet")),
  ).toBeVisible({ timeout: 15_000 });
}

test.describe("Day 2 · Products", () => {
  test.beforeAll(async ({ page }) => {
    await app.ensureAdmin(page, admin);
  });

  for (const p of data.products) {
    test(`প্রোডাক্ট: ${p.name}`, async ({ page }) => {
      await app.ensureAdmin(page, admin);
      await app.go(page, "/products");
      await waitForProductList(page);
      // backend-এ product name-unique check নেই — রি-রানে আগে থেকে থাকলে
      // duplicate তৈরি না করতে skip
      if (await page.getByText(p.name, { exact: true }).count()) return;
      await app.press(page, "Add product");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();

      await app.fillField(page, "#product-name", p.name);
      await selectByLabel(page, "#product-category", p.category);
      await app.fillField(page, "#product-price", p.sales_price, { typos: false });
      if (p.unit) await selectByLabel(page, "#product-unit", p.unit);

      await app.lookAround(page);
      await app.submitDialog(page, dialog, "Create product");
      await expect(dialog).toBeHidden({ timeout: 20_000 });
      await expect(page.getByText(p.name, { exact: true }).first()).toBeVisible({ timeout: 15_000 });
    });
  }

  test("প্রোডাক্ট এডিট (price)", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/products");
    const { name, sales_price } = data.edit;
    await waitForProductList(page);
    const row = page.locator("tr", { hasText: name }).first();
    await app.humanClick(row.getByRole("button", { name: `Actions for ${name}` }));
    await app.humanClick(page.getByRole("menuitem", { name: "Edit" }));
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await app.fillField(page, "#product-price", sales_price, { replace: true, typos: false });
    await app.press(dialog, "Save product");
    await expect(dialog).toBeHidden({ timeout: 20_000 });
    await expect(page.getByText(name, { exact: true }).first()).toBeVisible({ timeout: 15_000 });
  });

  test("প্রোডাক্ট ডিলিট", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    const doomed = data.products.find((p) => p.action === "delete");
    await app.go(page, "/products");
    await waitForProductList(page);
    const row = page.locator("tr", { hasText: doomed.name }).first();
    if (!(await row.count())) return; // আগের রানে মুছে গেছে
    await app.humanClick(row.getByRole("button", { name: `Actions for ${doomed.name}` }));
    await app.humanClick(page.getByRole("menuitem", { name: "Delete" }));
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    // confirm-টাই dialog-এর ভেতরের "Delete" বাটন (page-level নয়)
    await app.press(dialog, "Delete");
    await expect(dialog).toBeHidden({ timeout: 20_000 });
    await expect(page.getByText(doomed.name, { exact: true })).toHaveCount(0, { timeout: 15_000 });
  });
});
