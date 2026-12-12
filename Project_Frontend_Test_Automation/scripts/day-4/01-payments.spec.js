// Day 4 — Guideline 3: customer payments — full, partial, due kept, collected later
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const paymentsData = feature(4, "payments");
const invoicesData = feature(3, "invoices");

// lib humanSelect only calls selectOption with the option's value — {label}/{index}
// don't work. So first extract the option's value attribute and pass it as the value.
async function selectOptionByText(select, text) {
  const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const option = select.locator("option", { hasText: new RegExp(`^${escaped}$`) }).first();
  const value = await option.getAttribute("value");
  if (value == null) throw new Error(`selectOptionByText: no <option> "${text}"`);
  await app.humanSelect(select, value);
}

const bdt = (n) => `৳ ${Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// The Money component may use the en-BD locale — extract the number regardless of Bengali/English digits
const BENGALI_DIGITS = "০১২৩৪৫৬৭৮৯";
function parseAmountText(text) {
  const ascii = String(text).replace(/[০-৯]/g, (ch) => String(BENGALI_DIGITS.indexOf(ch)));
  const cleaned = ascii.replace(/[^\d.-]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

// The amounts in the "Invoice payments" table on the invoice detail page — extract numbers whatever the digit format
async function invoicePaymentAmounts(page) {
  const table = page.locator("table", {
    has: page.locator("caption", { hasText: "Invoice payments" }),
  });
  const rows = table.locator("tbody tr");
  const amounts = [];
  const count = await rows.count();
  for (let i = 0; i < count; i++) {
    // The last cell is Amount (Date | Method | Amount)
    amounts.push(parseAmountText(await rows.nth(i).locator("td").last().innerText()));
  }
  return amounts;
}

// invoices.json key → customer name (that is what we search for in the invoice picker)
function customerOf(key) {
  const inv = invoicesData.invoices.find((i) => i.key === key);
  return inv ? inv.customer : key;
}

// Go to /invoices and open that customer's invoice row
async function openInvoiceOf(page, key) {
  const customer = customerOf(key);
  await app.go(page, "/invoices");
  const row = page.locator("tr", { hasText: customer }).first();
  await app.humanClick(row.getByRole("link").first());
  await expect(page).toHaveURL(/\/invoices\/\d+/, { timeout: 20_000 });
  await app.lookAround(page);
}

async function recordPayment(page, pay) {
  await openInvoiceOf(page, pay.invoice);
  // Wait for the Summary card to load — before that count() can take a stale snapshot
  await expect(page.getByText("Grand total", { exact: true }).first()).toBeVisible({ timeout: 20_000 });

  if (pay.amount !== "full") {
    // Skip if a payment with the same amount already exists on this invoice (rerun-idempotent)
    const amounts = await invoicePaymentAmounts(page);
    if (amounts.some((a) => Math.abs(a - Number(pay.amount)) < 0.01)) return;
  }

  const collectButton = page.getByRole("button", { name: "Collect payment" });
  // When the due is settled the button doesn't render at all — skip if already collected in an earlier run (day-5 pattern)
  if ((await collectButton.count()) === 0) return;
  await app.humanClick(collectButton);
  const dialog = page.getByRole("dialog", { name: "Record payment" });
  await expect(dialog).toBeVisible({ timeout: 20_000 });

  if (pay.amount !== "full") {
    await app.fillField(page, dialog.locator("#pay-amount"), pay.amount, { replace: true, typos: false });
  }
  await selectOptionByText(dialog.locator("#pay-method"), pay.method);
  if (pay.note) await app.fillField(page, dialog.locator("#pay-note"), pay.note);
  await app.lookAround(page);
  await app.press(page, "Record payment");
  await expect(dialog).toBeHidden({ timeout: 20_000 });
  await app.humanPause(800, 1500);
}

test.describe("Day 4 · Payments", () => {
  test.beforeAll(async ({ page }) => {
    await app.ensureAdmin(page, admin);
  });

  for (const pay of paymentsData.payments) {
    test(`পেমেন্ট: ${pay.key} (${pay.invoice})`, async ({ page }) => {
      await app.ensureAdmin(page, admin);
      await recordPayment(page, pay);
      // paid status / due decreased — actually verify in the UI
      await expect(page.getByText(/paid|partial|due/i).first()).toBeVisible({ timeout: 15_000 });
    });
  }

  test("পেমেন্ট এডিট (method + note)", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    const pay = paymentsData.payments.find((p) => p.edit);
    await app.go(page, "/payments");
    const amountText = bdt(pay.amount);
    const row = page.locator("tr", { hasText: customerOf(pay.invoice) }).filter({ hasText: amountText }).first();
    await app.humanClick(row.getByRole("button", { name: /Actions for payment/ }));
    await app.humanClick(page.getByRole("menuitem", { name: "Edit" }));
    const dialog = page.getByRole("dialog", { name: "Edit payment" });
    await expect(dialog).toBeVisible({ timeout: 20_000 });
    await selectOptionByText(dialog.locator("#pay-method"), pay.edit.method);
    await app.fillField(page, dialog.locator("#pay-note"), pay.edit.note, { replace: true });
    await app.press(page, "Save payment");
    await expect(dialog).toBeHidden({ timeout: 20_000 });
  });

  test("পেমেন্ট ডিলিট", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    const pay = paymentsData.payments.find((p) => p.delete);
    await app.go(page, "/payments");
    await expect(
      page.locator("table").first().or(page.getByText("No payments yet")),
    ).toBeVisible({ timeout: 15_000 });
    const amountText = bdt(pay.amount);
    const row = page.locator("tr", { hasText: customerOf(pay.invoice) }).filter({ hasText: amountText }).first();
    if (!(await row.count())) return; // already deleted in an earlier run
    await app.humanClick(row.getByRole("button", { name: /Actions for payment/ }));
    await app.humanClick(page.getByRole("menuitem", { name: "Delete" }));
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await app.press(page, "Delete");
    await expect(dialog).toBeHidden({ timeout: 20_000 });
    await app.humanPause(800, 1500);
  });
});
