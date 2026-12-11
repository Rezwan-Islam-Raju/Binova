// Day 5 — গাইডলাইন ৩/৪: পুরো সপ্তাহের ডেটা দিয়ে ড্যাশবোর্ড + রিপোর্ট + লেজার মিলানো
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
  // draft + completeAfterEdit (যেমন inv-rina) শেষে completed হয়ে যায় — day-3 spec "Mark complete" করে
  const completed =
    inv.filter((i) => !i.draft || i.completeAfterEdit).length + feature(5, "collections").invoices.length;
  const drafts = inv.filter((i) => i.draft && !i.completeAfterEdit).length;
  // dashboard KPI-তে Walk-in কাস্টমার গণনায় আসে না (backend: is_walk_in = false)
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
    // Customers KPI = নাম করা কাস্টমার (backend-এ Walk-in বাদে)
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
    // মোট ইনভয়েস = completed + draft (সবগুলো page ১-এই, per_page=20)
    expect(total).toBe(counts.completed + counts.drafts);
    // Status pill "Completed" row-গুলো আছে
    await expect(page.getByText("Completed").first()).toBeVisible();
  });

  test("Expenses মোট সঠিক (data থেকে হিসাব)", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/expenses");
    // "৳ 46,669.00" — locale grouping/alignment আলাদা হতে পারে, তাই number হিসেবে তুলনা
    // getByText সরাসরি "Total for filters: ৳ …" লেখা div-টাই match করে —
    // parent (locator("..")) নিলে টেবিলের সব সংখ্যা মিশে ভুল যোগফল হয়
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
      // table অথবা "No data" — যেকোনো একটা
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
    // Invoices ট্যাবে তার ইনভয়েস + Due টুল Globally show
    await expect(page.getByText(/invoice|due/i).first()).toBeVisible();
  });

  test("Stock history-তে FIFO লেয়ারগুলো আছে", async ({ page }) => {
    await app.ensureAdmin(page, admin);
    await app.go(page, "/stock/layers");
    await expect(page.getByRole("button", { name: /Edit layer for/ }).first()).toBeVisible({ timeout: 15_000 });
    // Miniket Rice-এর ২ লেয়ার (stock in ২ বার) — 제품 filter দিয়ে চেক
    const combo = page.getByRole("combobox", { name: "Filter by product" });
    await app.humanClick(combo);
    await app.humanType(combo, "Miniket Rice", { typos: false });
    await app.humanClick(page.getByRole("option", { name: /Miniket Rice/ }).first());
    // filter apply → server refetch — Miniket-এর unlocked লেয়ারের Edit বোতাম দেখা পর্যন্ত অপেক্ষা
    const editButtons = page.getByRole("button", { name: "Edit layer for Miniket Rice 5kg" });
    await expect(editButtons.first()).toBeVisible({ timeout: 20_000 });
    expect(await editButtons.count()).toBeGreaterThanOrEqual(1);
  });
});
