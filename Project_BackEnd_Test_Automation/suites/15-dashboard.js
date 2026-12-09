import { ctx } from "../data/context.js";
import { addMoney, decimal, multiplyMoney } from "../src/money.js";
import { returnValueOracle, fifoOracle } from "../src/oracle.js";

function sum(values) {
  return addMoney(...values.map((value) => Number(value || 0)));
}

export async function run(t) {
  await t.step("15.01", "আজকের dashboard সারাংশ oracle-এর সঙ্গে মেলানো", async (s) => {
    const response = await s.get("/api/v1/dashboard/summary?period=today", { token: ctx.admin, expect: 200 });
    ctx.dashboardSummary = response.body;
    const invoices = ctx.expectedInvoices;
    const sales = sum([invoices.one.grand_total, invoices.two.grand_total, invoices.three.grand_total, invoices.four.grand_total]);
    const vat = sum([invoices.one.vat_amount, invoices.two.vat_amount, invoices.three.vat_amount, invoices.four.vat_amount]);
    const juiceLine = invoices.two.lines.find((line) => line.product_id === ctx.products["Mango Juice 250ml"].id);
    const restockRevenue = returnValueOracle({
      lineTotal: juiceLine.line_total,
      quantity: juiceLine.quantity,
      returnedQuantity: 4,
      grandTotal: invoices.two.grand_total,
      subTotal: invoices.two.sub_total,
    }) / 1.05;
    const wastageLine = invoices.four.lines.find((line) => line.product_id === ctx.products["Red Lentil 1kg"].id);
    const wastageRevenue = returnValueOracle({
      lineTotal: wastageLine.line_total,
      quantity: wastageLine.quantity,
      returnedQuantity: 1,
      grandTotal: invoices.four.grand_total,
      subTotal: invoices.four.sub_total,
    }) / 1.05;
    const revenue = decimal(
      sum([invoices.one.taxable_amount, invoices.two.taxable_amount, invoices.three.taxable_amount, invoices.four.taxable_amount])
      - restockRevenue
      - wastageRevenue,
    );
    const restockCost = multiplyMoney(4, ctx.products["Mango Juice 250ml"].layers[0][1]);
    const wastageLoss = fifoOracle(ctx.layersByProduct["Red Lentil 1kg"], 1).cogs;
    const cogs = decimal(invoices.oneCogs + invoices.twoCogs + invoices.threeCogs + invoices.fourCogs - restockCost - wastageLoss);
    const returnValue = sum([
      returnValueOracle({
        lineTotal: juiceLine.line_total, quantity: juiceLine.quantity, returnedQuantity: 4,
        grandTotal: invoices.two.grand_total, subTotal: invoices.two.sub_total,
      }),
      returnValueOracle({
        lineTotal: invoices.four.lines.find((line) => line.product_id === ctx.products["Red Lentil 1kg"].id).line_total,
        quantity: 5, returnedQuantity: 1, grandTotal: invoices.four.grand_total, subTotal: invoices.four.sub_total,
      }),
    ]);
    const expenses = addMoney(15000, 2350.5);
    ctx.expectedDashboard = {
      sales,
      vat_collected: vat,
      revenue,
      cost_of_goods: cogs,
      gross_profit: decimal(revenue - cogs),
      returns: returnValue,
      wastage_loss: wastageLoss,
      expenses,
      net_profit: decimal(revenue - cogs - expenses - wastageLoss),
      completed_invoices: 4,
      draft_invoices: 1,
      customers: 3,
      customer_due: decimal(invoices.four.grand_total - 1000 - 147),
    };
    for (const [field, expected] of Object.entries(ctx.expectedDashboard)) {
      if (!["completed_invoices", "draft_invoices", "customers"].includes(field)) {
        s.money(`dashboard ${field}`, response.body?.[field], expected);
      } else {
        s.eq(`dashboard ${field}`, response.body?.[field], expected);
      }
    }
  });

  await t.step("15.02", "সাপ্তাহিক dashboard-এ গতকালের expense", async (s) => {
    const response = await s.get("/api/v1/dashboard/summary?period=week", { token: ctx.admin, expect: 200 });
    s.money("week expenses", response.body?.expenses, 17800.5);
  });

  await t.step("15.02b", "মাসিক dashboard-এ গতকালের expense", async (s) => {
    const response = await s.get("/api/v1/dashboard/summary?period=month", { token: ctx.admin, expect: 200 });
    s.money("month expenses", response.body?.expenses, 17800.5);
  });

  await t.step("15.03", "Dashboard-এর low-stock পণ্য", async (s) => {
    const response = await s.get("/api/v1/dashboard/low-stock", { token: ctx.admin, expect: 200 });
    s.truthy("Potato Chips low stock", response.body?.some((item) => item.name === "Potato Chips 50g"));
  });

  await t.step("15.04", "সাম্প্রতিক invoice তালিকায় Draft-সহ", async (s) => {
    const response = await s.get("/api/v1/dashboard/recent-invoices", { token: ctx.admin, expect: 200 });
    s.truthy("draft invoice appears", response.body?.some((invoice) => invoice.id === ctx.invoices.draft?.id && invoice.status === "draft"));
  });

  await t.step("15.05", "Dashboard-এর due customer", async (s) => {
    const response = await s.get("/api/v1/dashboard/due-customers", { token: ctx.admin, expect: 200 });
    const habib = response.body?.find((customer) => customer.id === ctx.customers["Habib Traders"]?.id);
    s.money("Habib due", habib?.total_due, 1583);
  });

  await t.step("15.06", "সাম্প্রতিক expense তালিকা", async (s) => {
    const response = await s.get("/api/v1/dashboard/recent-expenses", { token: ctx.admin, expect: 200 });
    s.eq("today expense records", response.body?.filter((item) => item.expense_date === ctx.expenses["November shop rent"]?.expense_date).length, 2);
  });
}
