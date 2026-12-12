// Day 2 — Guideline 3: FIFO stock layers (Stock in) + layer edit/delete
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const data = feature(2, "stock");

// Type into the SearchPicker (combobox), then click the option
async function pickProduct(page, combobox, productName) {
  await app.humanClick(combobox);
  await app.humanType(combobox, productName, { typos: false });
  const option = page.getByRole("option", { name: new RegExp(productName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) }).first();
  await expect(option).toBeVisible({ timeout: 15_000 });
  await app.humanClick(option);
  await app.humanPause(400, 900);
}

async function addStockLayer(page, productName, entry) {
  await app.go(page, "/stock");
  await app.press(page, "Add stock");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  const combo = dialog.getByRole("combobox");
  await pickProduct(page, combo, productName);
  await app.fillField(page, "#stock-qty", entry.quantity, { typos: false });
  await app.fillField(page, "#stock-cost", entry.purchase_unit_cost, { typos: false });
  // keyboard.type is unreliable on input[type=date] (segment-based) —
  // the value must be set directly
  await page.locator("#stock-date").fill(app.resolveDate(entry.stock_date));

  await app.lookAround(page);
  // The submit is also "Add stock" — a page-level press would hit the header button;
  // must press the one inside the dialog (submitDialog also tolerates the "already exists" alert)
  await app.submitDialog(page, dialog, "Add stock");
  await expect(dialog).toBeHidden({ timeout: 20_000 });
}

// Count existing layers for a product by filtering on /stock/layers —
// idempotency guard: prevents creating duplicate layers on rerun.
// If there are no layers, EmptyState renders (no table at all) → returns 0.
async function countProductLayers(page, productName) {
  await app.go(page, "/stock/layers");
  const filterCombo = page.getByRole("combobox", { name: "Filter by product" });
  await pickProduct(page, filterCombo, productName);
  await app.humanPause(1000, 1800);
  // onSelect → useUrlState → router.push (async) — wait until product_id appears in the URL
  await page.waitForURL(/product_id=/, { timeout: 15_000 }).catch(() => {});

  // Picking a filter writes product_id into the URL — at the default per_page=20
  // layers could strand across pages, so fetch all layers on one page with per_page=100
  const params = new URL(page.url()).searchParams;
  const productId = params.get("product_id");
  if (productId) {
    const qs = new URLSearchParams({ product_id: productId, per_page: "100" });
    const pname = params.get("product_name");
    if (pname) qs.set("product_name", pname);
    await app.go(page, `/stock/layers?${qs.toString()}`);
  }

  // DataTable's caption "Stock layers" — that is the table's accessible name
  const table = page.getByRole("table", { name: "Stock layers" });
  const visible = await table
    .waitFor({ state: "visible", timeout: 15_000 })
    .then(() => true)
    .catch(() => false);
  if (!visible) return 0;
  return table.locator("tbody tr").count();
}

test.describe("Day 2 · Stock — FIFO layers", () => {
  test.beforeAll(async ({ page }) => {
    await app.ensureAdmin(page, admin);
  });

  for (const group of data.layers) {
    test(`Stock in: ${group.product}`, async ({ page }) => {
      await app.ensureAdmin(page, admin);
      // Idempotency: existing layers already cover the start of entries
      // (#1, #2 were added chronologically in earlier runs) — only missing ones get added.
      // If duplicates piled up in an earlier buggy run and existing >= entries.length,
      // the slice is empty → nothing more is added (the product still exists, so verify is satisfied too).
      // Note: Lux Soap's delete test does 1 delete + 1 replacement add per run
      // → the count always stays at expected, so this test skipping is fine.
      const existing = await countProductLayers(page, group.product);
      const missing = group.entries.slice(existing);
      for (const entry of missing) {
        await addStockLayer(page, group.product, entry);
      }
    });
  }

  test("Stock layer edit (unsold)", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    const { product, entryIndex, quantity, purchase_unit_cost } = data.edits.layerEdit;
    await app.go(page, "/stock/layers");
    // Narrow down by product filter
    const filterCombo = page.getByRole("combobox", { name: "Filter by product" });
    await pickProduct(page, filterCombo, product);
    await app.humanPause(1000, 1800);

    // entryIndex-th layer row (table is ordered by stock_date)
    const editBtn = page.getByRole("button", { name: `Edit layer for ${product}` }).nth(entryIndex);
    await app.humanClick(editBtn);
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await app.fillField(page, dialog.locator("input[type='number']").nth(0), quantity, { replace: true, typos: false });
    await app.fillField(page, dialog.locator("input[type='number']").nth(1), purchase_unit_cost, { replace: true, typos: false });
    await app.press(dialog, "Save changes");
    await expect(dialog).toBeHidden({ timeout: 20_000 });
  });

  test("Stock layer delete + 재입고", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    const { product, entryIndex, replacement } = data.edits.layerDelete;
    await app.go(page, "/stock/layers");
    const filterCombo = page.getByRole("combobox", { name: "Filter by product" });
    await pickProduct(page, filterCombo, product);
    await app.humanPause(1000, 1800);

    const delBtn = page.getByRole("button", { name: `Delete layer for ${product}` }).nth(entryIndex);
    await app.humanClick(delBtn);
    const confirm = page.getByRole("dialog");
    await expect(confirm).toBeVisible();
    // "Delete" as a substring also matches the row button "Delete layer for …" —
    // the confirm is the one inside the dialog
    await app.press(confirm, "Delete");
    await expect(confirm).toBeHidden({ timeout: 20_000 });
    await app.humanPause(800, 1500);

    // Restock the same product with the replacement quantity
    await addStockLayer(page, product, replacement);
  });
});
