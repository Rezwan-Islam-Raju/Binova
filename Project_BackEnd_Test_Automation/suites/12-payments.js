import { ctx } from "../data/context.js";
import { shiftDhakaDate } from "../src/dates.js";

export async function run(t) {
  await t.step("12.01", "First partial bKash payment on INV-1", async (s) => {
    const response = await s.post("/api/v1/payments", {
      token: ctx.admin,
      json: { invoice_id: ctx.invoices.one?.id, payment_method_id: ctx.paymentMethods.bKash, amount: "5000.00", payment_date: shiftDhakaDate(0) },
      expect: 201,
    });
    ctx.payments.first = response.body;
    s.eq("partial status", response.body?.invoice?.payment_status, "partial");
    s.money("remaining due", response.body?.invoice?.due_amount, 6077.5);
  });

  await t.step("12.02", "Payment above Due rejected", async (s) => {
    await s.post("/api/v1/payments", {
      token: ctx.admin,
      json: { invoice_id: ctx.invoices.one?.id, payment_method_id: ctx.paymentMethods.Cash, amount: "999999.00" },
      expect: 422, errorCode: "amount_exceeds_due",
    });
  });

  await t.step("12.03", "Payment on Draft invoice rejected", async (s) => {
    await s.post("/api/v1/payments", {
      token: ctx.admin,
      json: { invoice_id: ctx.invoices.draft?.id, payment_method_id: ctx.paymentMethods.Cash, amount: "1.00" },
      expect: 409, errorCode: "invoice_not_payable",
    });
  });

  await t.step("12.04", "Inactive payment method rejected", async (s) => {
    const created = await s.post("/api/v1/payment-methods", {
      token: ctx.admin, json: { name: "Inactive Test Method" }, expect: 201,
    });
    const inactive = await s.patch(`/api/v1/payment-methods/${created.body?.id}`, {
      token: ctx.admin, json: { status: "inactive" }, expect: 200,
    });
    await s.post("/api/v1/payments", {
      token: ctx.admin,
      json: { invoice_id: ctx.invoices.one?.id, payment_method_id: inactive.body?.id, amount: "1.00" },
      expect: 422, errorCode: "method_inactive",
    });
    await s.delete(`/api/v1/payment-methods/${created.body?.id}`, { token: ctx.admin, expect: 204 });
  });

  await t.step("12.05", "Edit first payment 5000 to 6000", async (s) => {
    const response = await s.patch(`/api/v1/payments/${ctx.payments.first?.id}`, {
      token: ctx.admin, json: { amount: "6000.00" }, expect: 200,
    });
    ctx.payments.first = response.body;
    s.money("updated payment amount", response.body?.amount, 6000);
    s.money("updated invoice due", response.body?.invoice?.due_amount, 5077.5);
  });

  await t.step("12.06", "Remaining payments on all four invoices", async (s) => {
    const entries = [
      [ctx.invoices.one, ctx.paymentMethods.Cash, "5077.50", "paid"],
      [ctx.invoices.two, ctx.paymentMethods.Cash, "1218.00", "paid"],
      [ctx.invoices.three, ctx.paymentMethods.Card, "357.00", "paid"],
      [ctx.invoices.four, ctx.paymentMethods.Nagad, "1000.00", "partial"],
    ];
    for (const [invoice, method, amount, expectedStatus] of entries) {
      const response = await s.post("/api/v1/payments", {
        token: ctx.admin,
        json: { invoice_id: invoice?.id, payment_method_id: method, amount, payment_date: shiftDhakaDate(0) },
        expect: 201,
      });
      ctx.payments[invoice?.id] = response.body;
      s.eq(`${invoice?.invoice_no} payment state`, response.body?.invoice?.payment_status, expectedStatus);
    }
  });

  await t.step("12.07", "Temporary wrong payment entry on INV-4", async (s) => {
    const response = await s.post("/api/v1/payments", {
      token: ctx.admin,
      json: { invoice_id: ctx.invoices.four?.id, payment_method_id: ctx.paymentMethods.Cash, amount: "200.00" },
      expect: 201,
    });
    ctx.payments.temporary = response.body;
  });

  await t.step("12.08", "Delete wrong payment & restore Due", async (s) => {
    await s.delete(`/api/v1/payments/${ctx.payments.temporary?.id}`, { token: ctx.admin, expect: 204 });
    const invoice = await s.get(`/api/v1/invoices/${ctx.invoices.four?.id}`, { token: ctx.admin, expect: 200 });
    s.money("restored invoice due", invoice.body?.due_amount, 1730);
  });

  await t.step("12.09", "Payment list invoice & method filters", async (s) => {
    const byInvoice = await s.get(`/api/v1/payments?invoice_id=${ctx.invoices.one?.id}`, { token: ctx.admin, expect: 200 });
    s.eq("INV-1 payment count", byInvoice.body?.items?.length, 2);
    const byMethod = await s.get(`/api/v1/payments?payment_method_id=${ctx.paymentMethods.bKash}`, { token: ctx.admin, expect: 200 });
    s.truthy("method filter", byMethod.body?.items?.every((item) => item.payment_method?.id === ctx.paymentMethods.bKash));
  });

  await t.step("12.10", "Read a single payment", async (s) => {
    const response = await s.get(`/api/v1/payments/${ctx.payments.first?.id}`, { token: ctx.admin, expect: 200 });
    s.money("payment detail amount", response.body?.amount, 6000);
  });

  await t.step("12.11", "Jamal's invoice list", async (s) => {
    const response = await s.get(`/api/v1/customers/${ctx.customers["Jamal Uddin"]?.id}/invoices`, { token: ctx.admin, expect: 200 });
    s.truthy("Jamal invoice found", response.body?.items?.some((invoice) => invoice.id === ctx.invoices.one?.id));
  });

  await t.step("12.12", "Jamal's payment list", async (s) => {
    const response = await s.get(`/api/v1/customers/${ctx.customers["Jamal Uddin"]?.id}/payments`, { token: ctx.admin, expect: 200 });
    s.eq("Jamal payments", response.body?.items?.length, 2);
  });

  await t.step("12.13", "List of customers with dues", async (s) => {
    const response = await s.get("/api/v1/customers/due", { token: ctx.admin, expect: 200 });
    s.truthy("Habib has due", response.body?.items?.some((customer) => customer.id === ctx.customers["Habib Traders"]?.id));
  });

  await t.step("12.14", "Prevent deleting Jamal who has invoices", async (s) => {
    await s.delete(`/api/v1/customers/${ctx.customers["Jamal Uddin"]?.id}`, {
      token: ctx.admin, expect: 409, errorCode: "customer_has_invoices",
    });
  });

  await t.step("12.15", "Prevent deleting used bKash method", async (s) => {
    await s.delete(`/api/v1/payment-methods/${ctx.paymentMethods.bKash}`, {
      token: ctx.admin, expect: 409, errorCode: "method_in_use",
    });
  });
}
