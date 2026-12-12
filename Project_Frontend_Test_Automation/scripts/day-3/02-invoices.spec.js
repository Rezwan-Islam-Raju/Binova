// Day 3 — Guideline 3: sales invoices (POS) — draft → edit → complete, walk-in_cash
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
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

  // Customer — Walk-in stays by default; pick a named customer
  if (inv.customer !== "Walk-in") {
    const customerPicker = page.getByRole("combobox", { name: "Customer" });
    await pickOption(page, customerPicker, inv.customer);
    await expect(page.getByText(`Selected: ${inv.customer}`, { exact: false })).toBeVisible({ timeout: 10_000 });
  } else {
    await expect(page.getByText(/Selected: .*Walk/i)).toBeVisible({ timeout: 10_000 });
  }

  // The lines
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

  // Look at the totals (guide 6: look once before submitting)
  await app.lookAround(page);
  await app.humanPause(800, 1500);
}

async function saveDraft(page) {
  await app.press(page, "Save as draft");
  await expect(page).toHaveURL(/\/invoices\/\d+/, { timeout: 30_000 });
}

async function completeAndMaybePay(page, inv) {
  await app.press(page, "Save & complete");
  // PaymentDialog opens — record if payFullAtSale, otherwise Close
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
    if (inv.draft) continue; // draft flow is covered by a separate test below
    test(`ইনভয়েস: ${inv.customer} (${inv.key})`, async ({ page }) => {
      await app.ensureAdmin(page, admin);
      // Skip if this customer's invoice already exists — day-5 activity uses this same search pattern
      // (search = ILIKE on invoice_no or customer name)
      await app.go(page, `/invoices?search=${encodeURIComponent(inv.customer)}`);
      await expect(
        page.locator("table").first().or(page.getByText("No invoices yet")),
      ).toBeVisible({ timeout: 15_000 });
      if (await page.locator("tbody tr").count()) {
        // Already created in an earlier run — go to the invoice detail and verify state instead of creating
        await app.humanClick(page.locator("tbody tr").first().getByRole("link").first());
        await expect(page).toHaveURL(/\/invoices\/\d+/, { timeout: 20_000 });
        await expect(page.getByText("Grand total", { exact: true }).first()).toBeVisible({ timeout: 20_000 });
        // If a partial run left a draft, only "Mark complete" remains — press it if the button exists
        const markComplete = page.getByRole("button", { name: "Mark complete" });
        if (await markComplete.count()) {
          await app.humanClick(markComplete);
          // If the mutation fails the button stays — check the state itself, not just a disclaimer
          await expect(markComplete).toHaveCount(0, { timeout: 20_000 });
        }
        await expect(page.getByText("Completed").first()).toBeVisible({ timeout: 20_000 });
        // For payFullAtSale invoices, if the payment wasn't recorded in an earlier run the due remains —
        // if the "Collect payment" button exists (renders whenever due>0), record via the dialog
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
      //.The Completed status pill is visible
      await expect(page.getByText("Completed").first()).toBeVisible({ timeout: 15_000 });
    });
  }

  test("Draft → এডিট → complete: Rina Khatun", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    const inv = invoicesData.invoices.find((i) => i.key === "inv-rina");

    // If the invoice already exists from an earlier run, go to its detail and finish the remaining
    // work according to state (not created → full flow; draft exists → edit+complete; completed → verify only)
    await app.go(page, `/invoices?search=${encodeURIComponent(inv.customer)}`);
    await expect(
      page.locator("table").first().or(page.getByText("No invoices yet")),
    ).toBeVisible({ timeout: 15_000 });
    if (await page.locator("tbody tr").count()) {
      await app.humanClick(page.locator("tbody tr").first().getByRole("link").first());
      await expect(page).toHaveURL(/\/invoices\/\d+/, { timeout: 20_000 });
      await expect(page.getByText("Grand total", { exact: true }).first()).toBeVisible({ timeout: 20_000 });
    } else {
      // 1) Save as draft
      await createInvoice(page, inv);
      await app.press(page, "Save as draft");
      await expect(page).toHaveURL(/\/invoices\/\d+/, { timeout: 30_000 });
      await expect(page.getByText("Draft").first()).toBeVisible({ timeout: 15_000 });
    }

    // 2) Edit draft → add a line + note — the "Edit draft" link only renders while the invoice is a draft
    const editLink = page.getByRole("link", { name: "Edit draft" });
    if (await editLink.count()) {
      await app.humanClick(editLink);
      await expect(page).toHaveURL(/\/edit/, { timeout: 20_000 });
      // If this route cold-compiles on the dev server, content arrives much later —
      // without waiting for the Note field, humanType hangs for 20s
      await expect(page.getByRole("textbox", { name: "Note", exact: true })).toBeVisible({ timeout: 60_000 });
      for (const line of inv.completeAfterEdit.addLines) {
        // If the line was already added in a partial run, don't add it again (avoid duplicate lines)
        const alreadyAdded = await page
          .getByLabel(`Quantity for ${line.product}`, { exact: true })
          .count();
        if (!alreadyAdded) await addProductLine(page, line.product, line.quantity);
      }
      await app.fillField(page, page.getByRole("textbox", { name: "Note", exact: true }), inv.completeAfterEdit.note, { replace: true });
      await app.press(page, "Save draft");
      await expect(page).toHaveURL(/\/invoices\/\d+$/, { timeout: 30_000 });
    }

    // 3) Mark complete → Completed (payment later — due remains) — the button exists while it's a draft
    const markComplete = page.getByRole("button", { name: "Mark complete" });
    if (await markComplete.count()) {
      await app.humanClick(markComplete);
      // If the mutation fails the button stays — "Completed" text can appear
      // elsewhere too, so the real proof is: the draft-only "Mark complete" button is gone
      await expect(markComplete).toHaveCount(0, { timeout: 20_000 });
    }
    await expect(page.getByText("Completed").first()).toBeVisible({ timeout: 20_000 });
  });
});
