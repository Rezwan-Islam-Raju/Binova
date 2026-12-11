// Day 4 — গাইডলাইন ৩: রিটার্ন — Restock (স্টকে ফেরত) ও Wastage (নষ্ট) দুই রকমই
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature } = require("../lib/data");

const admin = feature(1, "auth").shop;
const returnsData = feature(4, "returns");
const invoicesData = feature(3, "invoices");

// return type <select>-এর option value-ই "restock"/"wastage" — সোজা value দিয়ে select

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

      // ওই কাস্টমারের return আগে থেকে লিস্টে থাকলে skip — রি-রানে duplicate return হবে না
      // (/returns টেবিলে Customer column-এ customer.name দেখায়)
      await app.go(page, "/returns");
      await expect(
        page.locator("table").first().or(page.getByText("No returns yet")),
      ).toBeVisible({ timeout: 15_000 });
      if (await page.locator("tbody tr", { hasText: customer }).count()) return;

      // Step 1: invoice বেছে নেওয়া
      await app.go(page, "/returns/new");
      const invoiceBtn = page.getByRole("button", { name: new RegExp(customer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) }).first();
      await app.humanClick(invoiceBtn);
      await expect(page).toHaveURL(/\/returns\/new\?invoice_id=\d+/, { timeout: 20_000 });
      await app.lookAround(page);

      // Step 2: প্রতিটা item-এ qty + return type
      for (const item of ret.items) {
        const qty = page.getByLabel(`Return quantity for ${item.product}`, { exact: true });
        await app.fillField(page, qty, item.quantity, { typos: false });
        const typeSelect = page.getByLabel(`Return type for ${item.product}`, { exact: true });
        await app.humanSelect(typeSelect, item.returnType);
      }

      if (ret.note) {
        await app.fillField(page, page.getByRole("textbox", { name: "Note", exact: true }), ret.note);
      }

      // Server preview শেষ হওয়া পর্যন্ত অপেক্ষা — static pause-এর বদলে
      // summary-র "Return value" আর "—" না থাকলেই বোঝা যায় preview এসেছে
      const returnValue = page
        .getByText("Return value", { exact: true })
        .locator("xpath=following-sibling::span[1]");
      await expect(returnValue).not.toHaveText("—", { timeout: 20_000 });

      // Refund method প্রয়োজন হলে (due covered হলে required) — select-এর required attribute দেখে বাছাই
      // lib humanSelect {index} বোঝে না — option-এর valueAttr বের করে value হিসেবে দিই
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
