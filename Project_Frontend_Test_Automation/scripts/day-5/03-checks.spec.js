// Day 5 — Guideline 3/4: reconcile dashboard + reports + ledger with the whole week's data
const { test, expect } = require("../lib/fixture");
const app = require("../lib/app");
const { feature, loadDay } = require("../lib/data");

const admin = feature(1, "auth").shop;

async function kpiValue(page, label) {
  // Kpi card: <p>label</p><p>value</p> siblings
  const labelEl = page.locator("p", { hasText: label }).filter({ hasText: new RegExp(`^${label}$`) }).first();
  return labelEl.locator("xpath=following-sibling::p[1]").innerText();
}

//(objects)
function expectedCounts() {
  const inv = feature(3, "invoices").invoices;
  // draft + completeAfterEdit (e.g. inv-rina) end up completed at the end — day-3 spec does "Mark complete"
  const completed =
    inv.filter((i) => !i.draft || i.completeAfterEdit).length + feature(5, "collections").invoices.length;
  const drafts = inv.filter((i) => i.draft && !i.completeAfterEdit).length;
  // The dashboard KPI does not count Walk-in customers (backend: is_walk_in = false)
  const customers = feature(3, "customers").customers.filter((c) => !c.delete).length;
  return { completed, drafts, customers };
}

function expectedExpenseTotal() {
  const d4 = feature(4, "expenses").expenses.filter((e) => !e.delete).reduce((s, e) => s + Number(e.amount), 0);
  const d5 = feature(5, "collections").expenses.reduce((s, e) => s + Number(e.amount), 0);
  return d4 + d5;
}

test.describe("Day 5 · Checks — ড্যাশবোর্ড ও রিপোর্ট মেলানো", () => {
  test.beforeAll(async ({ page }) => {
    await app.ensureAdmin(page, admin);
  });

  test("Dashboard KPI-গুলো সঠিক সংখ্যা দেখাচ্ছে", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/dashboard");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await app.lookAround(page);

    const counts = expectedCounts();
    expect(await kpiValue(page, "Completed invoices")).toBe(String(counts.completed));
    expect(await kpiValue(page, "Draft invoices")).toBe(String(counts.drafts));
    // Customers KPI = named customers (excluding Walk-in on the backend)
    expect(Number(await kpiValue(page, "Customers"))).toBe(counts.customers);
    // Customer due > 0 (Nishat/Rina unpaid)
    const due = await kpiValue(page, "Customer due");
    expect(due).toContain("৳");
    expect(Number(due.replace(/[^\d.-]/g, ""))).toBeGreaterThan(0);
  });

  test("Invoices তালিকা: সবগুলো completed, due-গুলো", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/invoices");
    const rows = page.locator("tbody tr");
    await expect(rows.first()).toBeVisible({ timeout: 15_000 });
    const total = await rows.count();
    const counts = expectedCounts();
    // Total invoices = completed + draft (all on page 1, per_page=20)
    expect(total).toBe(counts.completed + counts.drafts);
    // Rows with the "Completed" status pill exist
    await expect(page.getByText("Completed").first()).toBeVisible();
  });

  test("Expenses মোট সঠিক (data থেকে হিসাব)", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/expenses");
    // "৳ 46,669.00" — locale grouping/alignment may differ, so compare as numbers
    // getByText directly matches the div containing "Total for filters: ৳ …" —
    // taking the parent (locator("..")) would mix in all table numbers and give a wrong sum
    const totalText = await page
      .getByText("Total for filters:")
      .first()
      .innerText({ timeout: 15_000 });
    const shown = Number(totalText.replace(/[^\d.-]/g, ""));
    expect(shown).toBeCloseTo(expectedExpenseTotal(), 2);
  });

  test("Reports — ৫টাই পেজে table/total render", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    for (const key of ["sales", "profit-loss", "due", "stock", "expenses"]) {
      await app.go(page, `/reports/${key}`);
      await expect(page.getByText("Period:")).toBeVisible({ timeout: 20_000 });
      // either a table or "No data" — one of the two
      const hasTable = await page.locator("table tbody tr").count();
      const hasEmpty = await page.getByText("No data for this period").count();
      expect(hasTable > 0 || hasEmpty > 0).toBeTruthy();
      await app.lookAround(page);
    }
  });

  test("কাস্টমার লেজার: Nishat-এর due দেখা যাচ্ছে", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/customers");
    const row = page.locator("tr", { hasText: "Nishat Parvin" }).first();
    await app.humanClick(row.getByRole("link").first());
    await expect(page).toHaveURL(/\/customers\/\d+/, { timeout: 20_000 });
    await app.lookAround(page);
    // On the Invoices tab her invoices + Due tool show globally
    await expect(page.getByText(/invoice|due/i).first()).toBeVisible();
  });

  test("Stock history-তে FIFO লেয়ারগুলো আছে", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/stock/layers");
    await expect(page.getByRole("button", { name: /Edit layer for/ }).first()).toBeVisible({ timeout: 15_000 });
    // Miniket Rice has 2 layers (stocked in twice) — check via the product filter
    const combo = page.getByRole("combobox", { name: "Filter by product" });
    await app.humanClick(combo);
    await app.humanType(combo, "Miniket Rice", { typos: false });
    await app.humanClick(page.getByRole("option", { name: /Miniket Rice/ }).first());
    // filter apply → server refetch — wait until Miniket's unlocked layer Edit button appears
    const editButtons = page.getByRole("button", { name: "Edit layer for Miniket Rice 5kg" });
    await expect(editButtons.first()).toBeVisible({ timeout: 20_000 });
    expect(await editButtons.count()).toBeGreaterThanOrEqual(1);
  });
});
