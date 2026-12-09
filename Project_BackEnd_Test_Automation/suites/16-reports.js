import { ctx } from "../data/context.js";
import { shiftDhakaDate } from "../src/dates.js";
import { addMoney } from "../src/money.js";

const reportNames = ["sales", "profit-loss", "due", "stock", "expenses"];

export async function run(t) {
  await t.step("16.01", "Sales report JSON", async (s) => {
    const response = await s.get("/api/v1/reports/sales?period=this_month", { token: ctx.admin, expect: 200 });
    s.truthy("sales report rows", Array.isArray(response.body?.rows));
    s.truthy("sales report totals", response.body?.totals && typeof response.body.totals === "object");
    const today = shiftDhakaDate(0);
    const todayRow = response.body?.rows?.find((row) => row.date === today);
    s.truthy("report includes today", Boolean(todayRow));
    s.money("today sales row", todayRow?.sales, addMoney(
      ctx.invoices.one?.grand_total,
      ctx.invoices.two?.grand_total,
      ctx.invoices.three?.grand_total,
      ctx.invoices.four?.grand_total,
    ));
    s.money("sales report total", response.body?.totals?.sales, todayRow?.sales);
    s.money("sales report VAT", response.body?.totals?.vat, addMoney(
      ctx.invoices.one?.vat_amount,
      ctx.invoices.two?.vat_amount,
      ctx.invoices.three?.vat_amount,
      ctx.invoices.four?.vat_amount,
    ));
  });

  await t.step("16.02", "Profit and loss report JSON", async (s) => {
    const response = await s.get("/api/v1/reports/profit-loss?period=this_month", { token: ctx.admin, expect: 200 });
    s.truthy("profit/loss report totals", response.body?.totals && typeof response.body.totals === "object");
    s.money("gross profit report", response.body?.totals?.gross_profit, ctx.expectedDashboard?.gross_profit);
    const yesterday = shiftDhakaDate(-1);
    const monthExpenses = yesterday.slice(0, 7) === shiftDhakaDate(0).slice(0, 7)
      ? addMoney(ctx.expectedDashboard?.expenses, ctx.expenses["Rice delivery van"]?.amount)
      : ctx.expectedDashboard?.expenses;
    const expectedMonthNetProfit = Number(ctx.expectedDashboard?.gross_profit)
      - Number(monthExpenses)
      - Number(ctx.expectedDashboard?.wastage_loss);
    s.money("net profit report", response.body?.totals?.net_profit, expectedMonthNetProfit);
  });

  await t.step("16.03", "Due report শুধু outstanding invoice দেখায়", async (s) => {
    const response = await s.get("/api/v1/reports/due?period=this_month", { token: ctx.admin, expect: 200 });
    s.eq("only one invoice is due", response.body?.rows?.length, 1);
    s.truthy("due report includes Habib invoice", response.body?.rows?.some((row) => row.invoice_no === ctx.invoices.four?.invoice_no));
    s.money("outstanding due total", response.body?.totals?.due, ctx.returns.wastage?.invoice?.due_amount);
  });

  await t.step("16.04", "Stock report-এ ডেমো products", async (s) => {
    const response = await s.get("/api/v1/reports/stock?period=this_month", { token: ctx.admin, expect: 200 });
    s.truthy("stock report includes product rows", response.body?.rows?.length >= 6);
    const invoices = [ctx.invoices.one, ctx.invoices.two, ctx.invoices.three, ctx.invoices.four];
    for (const product of Object.values(ctx.products)) {
      const sold = invoices.flatMap((invoice) => invoice?.lines || [])
        .filter((line) => line.product_id === product.id)
        .reduce((total, line) => total + Number(line.quantity), 0);
      const restocked = (ctx.returns.restock?.items || [])
        .filter((item) => item.product_id === product.id && item.return_type === "restock")
        .reduce((total, item) => total + Number(item.quantity), 0);
      const startingStock = product.layers.reduce((total, layer) => total + layer[0], 0);
      const row = response.body?.rows?.find((item) => item.product === product.name);
      if (row) s.money(`${product.name} report stock`, row.current_stock, startingStock - sold + restocked);
    }
  });

  await t.step("16.05", "Expense report-এ category অনুযায়ী তথ্য", async (s) => {
    const today = shiftDhakaDate(0);
    const response = await s.get(`/api/v1/reports/expenses?from=${today}&to=${today}`, { token: ctx.admin, expect: 200 });
    s.truthy("expense report includes rows", response.body?.rows?.length > 0);
    s.money("today report expenses", response.body?.totals?.amount, 17350.5);
  });

  await t.step("16.06", "সব রিপোর্ট Excel export", async (s) => {
    for (const name of reportNames) {
      const response = await s.get(`/api/v1/reports/${name}?period=this_month&format=excel`, {
        token: ctx.admin, expect: 200, responseType: "excel",
      });
      s.truthy(`${name} Excel is nonempty`, response.raw?.length > 2);
      s.truthy(`${name} Excel content type`, response.headers.get("content-type")?.includes("spreadsheetml"));
    }
  });

  await t.step("16.07", "অবৈধ report period প্রত্যাখ্যান", async (s) => {
    await s.get("/api/v1/reports/sales?period=yesterday", {
      token: ctx.admin, expect: 422, errorCode: "validation_error",
    });
  });
}
