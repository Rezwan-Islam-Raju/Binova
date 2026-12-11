// Day 3 — গাইডলাইন ৩: সেলস ইনভয়েস (POS) — draft → edit → complete, walk-in_cash
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const invoicesData = feature(3, "invoices");

// lib humanSelect শুধু option-এর value দিয়ে selectOption করে — {label}/{index}
// দিলে কাজ করে না। তাই আগে option-এর valueAttr বের করে value হিসেবে দিই।
async function selectOptionByText(select, text) {
  const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const option = select.locator("option", { hasText: new RegExp(`^${escaped}$`) }).first();
  const value = await option.getAttribute("value");
  if (value == null) throw new Error(`selectOptionByText: no <option> "${text}"`);
  await app.humanSelect(select, value);
}

async function pickOption(page, combobox, text) {
  await app.humanClick(combobox);
  await app.humanType(combobox, text, { typos: false });
  const option = page.getByRole("option", { name: new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) }).first();
  await expect(option).toBeVisible({ timeout: 15_000 });
  await app.humanClick(option);
  await app.humanPause(400, 900);
}

async function addProductLine(page, productName, quantity) {
  const picker = page.getByRole("combobox", { name: "Add product" });
  await pickOption(page, picker, productName);
  const qty = page.getByLabel(`Quantity for ${productName}`, { exact: true });
  await expect(qty).toBeVisible({ timeout: 10_000 });
  await app.fillField(page, qty, quantity, { typos: false, replace: true });
}

async function createInvoice(page, inv) {
  await app.go(page, "/invoices/new");
  await app.lookAround(page);

  // Customer — Walk-in ডিফল্টে থাকে; নাম করা কাস্টমার বেছে নিই
  if (inv.customer !== "Walk-in") {
    const customerPicker = page.getByRole("combobox", { name: "Customer" });
    await pickOption(page, customerPicker, inv.customer);
    await expect(page.getByText(`Selected: ${inv.customer}`, { exact: false })).toBeVisible({ timeout: 10_000 });
  } else {
    await expect(page.getByText(/Selected: .*Walk/i)).toBeVisible({ timeout: 10_000 });
  }

  // লাইনগুলো
  for (const line of inv.lines) {
    await addProductLine(page, line.product, line.quantity);
  }

  // Invoice discount / date / note
  if (inv.invoice_discount) {
    await app.fillField(page, page.getByLabel("Invoice discount", { exact: true }), inv.invoice_discount, { typos: false });
  }
  if (inv.note) {
    await app.fillField(page, page.getByRole("textbox", { name: "Note", exact: true }), inv.note);
  }

  // Totals দেখা (guide ৬: জমা দেওয়ার আগে একবার দেখা)
  await app.lookAround(page);
  await app.humanPause(800, 1500);
}

async function saveDraft(page) {
  await app.press(page, "Save as draft");
  await expect(page).toHaveURL(/\/invoices\/\d+/, { timeout: 30_000 });
}

async function completeAndMaybePay(page, inv) {
  await app.press(page, "Save & complete");
  // PaymentDialog খোলে — payFullAtSale থাকলে 기록, না হলে Close
  const payDialog = page.getByRole("dialog", { name: "Record payment" });
  await expect(payDialog).toBeVisible({ timeout: 30_000 });
  if (inv.payFullAtSale) {
    await selectOptionByText(payDialog.locator("#pay-method"), inv.payFullAtSale.method);
    await app.fillField(page, payDialog.locator("#pay-note"), inv.payFullAtSale.note);
    await app.lookAround(page);
    await app.press(page, "Record payment");
    await expect(payDialog).toBeHidden({ timeout: 20_000 });
  } else {
    await app.press(page, "Close");
    await expect(payDialog).toBeHidden({ timeout: 20_000 });
  }
  await expect(page).toHaveURL(/\/invoices\/\d+/, { timeout: 30_000 });
}

test.describe("Day 3 · Sales invoices", () => {
  test.beforeAll(async ({ page }) => {
    await app.ensureAdmin(page, admin);
  });

  for (const inv of invoicesData.invoices) {
    if (inv.draft) continue; // draft flow নিচে আলাদা test-এ
    test(`ইনভয়েস: ${inv.customer} (${inv.key})`, async ({ page }) => {
      await app.ensureAdmin(page, admin);
      // ওই কাস্টমারের invoice আগে থেকে থাকলে skip — day-5 activity-ও এই search pattern ব্যবহার করে
      // (search = invoice_no বা customer name-এ ILIKE)
      await app.go(page, `/invoices?search=${encodeURIComponent(inv.customer)}`);
      await expect(
        page.locator("table").first().or(page.getByText("No invoices yet")),
      ).toBeVisible({ timeout: 15_000 });
      if (await page.locator("tbody tr").count()) {
        // আগে তৈরি হয়ে গেছে — create না করে invoice detail-ে গিয়ে state verify করা
        await app.humanClick(page.locator("tbody tr").first().getByRole("link").first());
        await expect(page).toHaveURL(/\/invoices\/\d+/, { timeout: 20_000 });
        await expect(page.getByText("Grand total", { exact: true }).first()).toBeVisible({ timeout: 20_000 });
        // আংশিক রানে draft পড়ে গেলে শুধু "Mark complete" বাকি — button থাকলেই চাপি
        const markComplete = page.getByRole("button", { name: "Mark complete" });
        if (await markComplete.count()) {
          await app.humanClick(markComplete);
          // mutation fail হলে button থেকে যায় — স্ব teşekkürে disclaimer না, 상태ই check
          await expect(markComplete).toHaveCount(0, { timeout: 20_000 });
        }
        await expect(page.getByText("Completed").first()).toBeVisible({ timeout: 20_000 });
        // payFullAtSale invoice-এ আগের রানে payment record না হয়ে থাকলে due থেকে যায় —
        // "Collect payment" button (due>0 হলেই render হয়) থাকলে dialog দিয়ে record করা
        if (inv.payFullAtSale) {
          const collectButton = page.getByRole("button", { name: "Collect payment" });
          if (await collectButton.count()) {
            await app.humanClick(collectButton);
            const payDialog = page.getByRole("dialog", { name: "Record payment" });
            await expect(payDialog).toBeVisible({ timeout: 20_000 });
            await selectOptionByText(payDialog.locator("#pay-method"), inv.payFullAtSale.method);
            await app.fillField(page, payDialog.locator("#pay-note"), inv.payFullAtSale.note);
            await app.lookAround(page);
            await app.press(page, "Record payment");
            await expect(payDialog).toBeHidden({ timeout: 20_000 });
          }
        }
        return;
      }

      await createInvoice(page, inv);
      await completeAndMaybePay(page, inv);
      //.Completed স্ট্যাটাস pill দেখা যাচ্ছে
      await expect(page.getByText("Completed").first()).toBeVisible({ timeout: 15_000 });
    });
  }

  test("Draft → এডিট → complete: Rina Khatun", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    const inv = invoicesData.invoices.find((i) => i.key === "inv-rina");

    // আগের রানে invoice থেকে থাকলে সেটার detail-ে গিয়ে state অনুযায়ী বাকি কাজ
    // (created নেই → full flow; draft আছে → edit+complete; completed → শুধু verify)
    await app.go(page, `/invoices?search=${encodeURIComponent(inv.customer)}`);
    await expect(
      page.locator("table").first().or(page.getByText("No invoices yet")),
    ).toBeVisible({ timeout: 15_000 });
    if (await page.locator("tbody tr").count()) {
      await app.humanClick(page.locator("tbody tr").first().getByRole("link").first());
      await expect(page).toHaveURL(/\/invoices\/\d+/, { timeout: 20_000 });
      await expect(page.getByText("Grand total", { exact: true }).first()).toBeVisible({ timeout: 20_000 });
    } else {
      // ১) draft হিসেবে save
      await createInvoice(page, inv);
      await app.press(page, "Save as draft");
      await expect(page).toHaveURL(/\/invoices\/\d+/, { timeout: 30_000 });
      await expect(page.getByText("Draft").first()).toBeVisible({ timeout: 15_000 });
    }

    // ২) Edit draft → লাইন যোগ + নোট — invoice draft অবস্থায় থাকলেই "Edit draft" link render হয়
    const editLink = page.getByRole("link", { name: "Edit draft" });
    if (await editLink.count()) {
      await app.humanClick(editLink);
      await expect(page).toHaveURL(/\/edit/, { timeout: 20_000 });
      // dev server-এ এই route cold compile হলে content অনেক দেরিতে আসে —
      // Note field না দেখা পর্যন্ত অপেক্ষা না করলে humanType 20s-এ hang করে
      await expect(page.getByRole("textbox", { name: "Note", exact: true })).toBeVisible({ timeout: 60_000 });
      for (const line of inv.completeAfterEdit.addLines) {
        // আংশিক রানে line আগে থেকেই add হয়ে থাকলে আবার add না করা (duplicate line এড়ানো)
        const alreadyAdded = await page
          .getByLabel(`Quantity for ${line.product}`, { exact: true })
          .count();
        if (!alreadyAdded) await addProductLine(page, line.product, line.quantity);
      }
      await app.fillField(page, page.getByRole("textbox", { name: "Note", exact: true }), inv.completeAfterEdit.note, { replace: true });
      await app.press(page, "Save draft");
      await expect(page).toHaveURL(/\/invoices\/\d+$/, { timeout: 30_000 });
    }

    // ৩) Mark complete → Completed (পেমেন্ট পরে — due থাকে) — draft থাকলেই button থাকে
    const markComplete = page.getByRole("button", { name: "Mark complete" });
    if (await markComplete.count()) {
      await app.humanClick(markComplete);
      // mutation fail হলে button থেকে যায় — "Completed" text অন্য জায়গায়ও
      // পাওয়া যেতে পারে, তাই আসল প্রমাণ: draft-only "Mark complete" button আর নেই
      await expect(markComplete).toHaveCount(0, { timeout: 20_000 });
    }
    await expect(page.getByText("Completed").first()).toBeVisible({ timeout: 20_000 });
  });
});
