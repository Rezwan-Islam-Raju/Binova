// Day 2 — গাইডলাইন ৩: FIFO স্টক লেয়ার (Stock in) + layer edit/delete
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const data = feature(2, "stock");

// SearchPicker (combobox)-এ 타이핑 후 옵션 클릭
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
  // input[type=date]-এ keyboard.type নির্ভরযোগ্য নয় (segment-ভিত্তিক) —
  // value সরাসরি set করতে হয়
  await page.locator("#stock-date").fill(app.resolveDate(entry.stock_date));

  await app.lookAround(page);
  // submit-ও "Add stock" — page-level press হলে header বাটন catch করে;
  // dialog-এর ভেতরেরটাই চাপতে হবে (submitDialog "already exists" alert-ও সহ্য করে)
  await app.submitDialog(page, dialog, "Add stock");
  await expect(dialog).toBeHidden({ timeout: 20_000 });
}

// /stock/layers-এ product ফিল্টার করে existing layer গোনা —
// idempotency guard: rerun-এ duplicate layer তৈরি বন্ধ করতে।
// layer না থাকলে EmptyState render হয় (table-ই থাকে না) → 0 ফেরত দেয়।
async function countProductLayers(page, productName) {
  await app.go(page, "/stock/layers");
  const filterCombo = page.getByRole("combobox", { name: "Filter by product" });
  await pickProduct(page, filterCombo, productName);
  await app.humanPause(1000, 1800);
  // onSelect → useUrlState → router.push (async) — URL-এ product_id না আসা পর্যন্ত অপেক্ষা
  await page.waitForURL(/product_id=/, { timeout: 15_000 }).catch(() => {});

  // ফিল্টার বাছাই URL-এ product_id লেখে — default per_page=20-এ
  // pagination-এ strand না হয়, তাই per_page=100 দিয়ে সব layer এক পেজে আনা
  const params = new URL(page.url()).searchParams;
  const productId = params.get("product_id");
  if (productId) {
    const qs = new URLSearchParams({ product_id: productId, per_page: "100" });
    const pname = params.get("product_name");
    if (pname) qs.set("product_name", pname);
    await app.go(page, `/stock/layers?${qs.toString()}`);
  }

  // DataTable-এর caption "Stock layers" — সেটাই table-এর accessible name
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
      // Idempotency: আগে থেকে থাকা layer গুলো entries-এর শুরুটা ধরে নিয়েছে
      // (আগের run-এ #1, #2 chronologically add হয়েছিল) — শুধু missing গুলো add হয়।
      // আগের buggy run-এ duplicate জমে existing >= entries.length হলে
      // slice খালি → আর কিছু add হয় না (product থাকে, তাই verify-ও satisfied)।
      // Note: Lux Soap-এর delete test প্রতি rে ১টা delete + ১টা replacement add
      // করে → count সবসময় expected-এই থাকে, তাই এই test skip হলেও ঠিক আছে।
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
    // 제품 필터로 좁히기
    const filterCombo = page.getByRole("combobox", { name: "Filter by product" });
    await pickProduct(page, filterCombo, product);
    await app.humanPause(1000, 1800);

    // entryIndex번째 layer row (표는 stock_date 순)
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
    // "Delete" substring "Delete layer for …" row বাটনকেও match করে —
    // confirm-টা dialog-এর ভেতরেরটাই
    await app.press(confirm, "Delete");
    await expect(confirm).toBeHidden({ timeout: 20_000 });
    await app.humanPause(800, 1500);

    // 같은 제품에 replacement 수량으로 다시 입고
    await addStockLayer(page, product, replacement);
  });
});
