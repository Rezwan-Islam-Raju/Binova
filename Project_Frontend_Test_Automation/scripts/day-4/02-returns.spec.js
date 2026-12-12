// Day 4 — Guideline 3: returns — both Restock (back to stock) and Wastage (damaged)
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const returnsData = feature(4, "returns");
const invoicesData = feature(3, "invoices");

// The return type <select>'s option values are "restock"/"wastage" — select directly by value

function customerOf(key) {
  const inv = invoicesData.invoices.find((i) => i.key === key);
  return inv ? inv.customer : key;
}

test.describe("Day 4 · Returns", () => {
  test.beforeAll(async ({ page }) => {
    await app.ensureAdmin(page, admin);
  });

  for (const ret of returnsData.returns) {
    test(`রিটার্ন: ${ret.key} (${ret.invoice})`, async ({ page }) => {
      await app.ensureAdmin(page, admin);
      const customer = customerOf(ret.invoice);

      // Skip if this customer's return is already in the list — no duplicate return on rerun
      // (the /returns table shows customer.name in the Customer column)
      await app.go(page, "/returns");
      await expect(
        page.locator("table").first().or(page.getByText("No returns yet")),
      ).toBeVisible({ timeout: 15_000 });
      if (await page.locator("tbody tr", { hasText: customer }).count()) return;

      // Step 1: pick the invoice
      await app.go(page, "/returns/new");
      const invoiceBtn = page.getByRole("button", { name: new RegExp(customer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) }).first();
      await app.humanClick(invoiceBtn);
      await expect(page).toHaveURL(/\/returns\/new\?invoice_id=\d+/, { timeout: 20_000 });
      await app.lookAround(page);

      // Step 2: quantity + return type for each item
      for (const item of ret.items) {
        const qty = page.getByLabel(`Return quantity for ${item.product}`, { exact: true });
        await app.fillField(page, qty, item.quantity, { typos: false });
        const typeSelect = page.getByLabel(`Return type for ${item.product}`, { exact: true });
        await app.humanSelect(typeSelect, item.returnType);
      }

      if (ret.note) {
        await app.fillField(page, page.getByRole("textbox", { name: "Note", exact: true }), ret.note);
      }

      // Wait until the server preview finishes — instead of a static pause,
      // once the summary's "Return value" is no longer "—" we know the preview arrived
      const returnValue = page
        .getByText("Return value", { exact: true })
        .locator("xpath=following-sibling::span[1]");
      await expect(returnValue).not.toHaveText("—", { timeout: 20_000 });

      // Pick a refund method if required (required when due is covered) — check the select's required attribute
      // lib humanSelect doesn't understand {index} — extract the option's valueAttr and pass it as the value
      const refundSelect = page.locator("label", { hasText: "Refund method" }).locator("select");
      const isRequired = await refundSelect.evaluate((el) => el.required);
      if (isRequired) {
        const firstMethodValue = await refundSelect.locator("option").nth(1).getAttribute("value");
        if (firstMethodValue == null) throw new Error("refund method option not found");
        await app.humanSelect(refundSelect, firstMethodValue);
      }

      await app.lookAround(page);
      await app.press(page, "Save return");
      await expect(page).toHaveURL(/\/returns\/\d+/, { timeout: 30_000 });
      await app.humanPause(800, 1500);
    });
  }
});
