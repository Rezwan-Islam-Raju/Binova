import { ctx } from "../data/context.js";
import { invoiceOracle, fifoOracle } from "../src/oracle.js";
import { shiftDhakaDate } from "../src/dates.js";

function line(product, quantity, discount = "0.00") {
  const record = ctx.products[product];
  return {
    product_id: record.id,
    quantity: String(quantity),
    unit_price: record.price,
    line_discount_amount: discount,
  };
}

function assertTotals(s, actual, expected, label) {
  for (const key of ["sub_total", "invoice_discount_amount", "taxable_amount", "vat_amount", "grand_total"]) {
    s.money(`${label} ${key}`, actual?.[key], expected[key]);
  }
}

export async function run(t) {
  ctx.invoiceBodies = {};
  ctx.invoiceBodies.one = {
    customer_id: ctx.customers["Jamal Uddin"]?.id,
    invoice_date: shiftDhakaDate(0),
    lines: [line("Miniket Rice 5kg", 22, "100.00"), line("Soybean Oil 1L", 5)],
    invoice_discount_amount: "200.00",
  };
  ctx.invoiceOracle = invoiceOracle(ctx.invoiceBodies.one.lines, 5, 200);
  ctx.expectedInvoices = { one: ctx.invoiceOracle };

  await t.step("11.01", "Invoice preview math matches oracle", async (s) => {
    const response = await s.post("/api/v1/invoices/preview", {
      token: ctx.admin,
      json: { lines: ctx.invoiceBodies.one.lines, invoice_discount_amount: "200.00" },
      expect: 200,
    });
    assertTotals(s, response.body, ctx.invoiceOracle, "preview");
    s.money("preview line total 1", response.body?.lines?.[0]?.line_total, 9800);
    s.money("preview line total 2", response.body?.lines?.[1]?.line_total, 950);
  });

  await t.step("11.02", "Create Rice draft invoice, stock unchanged", async (s) => {
    const response = await s.post("/api/v1/invoices", {
      token: ctx.admin,
      json: { customer_id: ctx.customers["Jamal Uddin"]?.id, lines: [line("Miniket Rice 5kg", 20)] },
      expect: 201,
    });
    ctx.invoices.one = response.body;
    s.eq("draft status", response.body?.status, "draft");
    s.money("draft invoice stock untouched", response.body?.lines?.[0]?.cost_of_goods ?? 0, 0);
  });

  await t.step("11.03", "Edit draft invoice with full lines & discount", async (s) => {
    const response = await s.patch(`/api/v1/invoices/${ctx.invoices.one?.id}`, {
      token: ctx.admin, json: ctx.invoiceBodies.one, expect: 200,
    });
    ctx.invoices.one = response.body;
    assertTotals(s, response.body, ctx.invoiceOracle, "updated invoice");
  });

  await t.step("11.04", "Complete invoice & verify FIFO COGS", async (s) => {
    const expectedRice = fifoOracle(ctx.layersByProduct["Miniket Rice 5kg"], 22).cogs;
    const expectedOil = fifoOracle(ctx.layersByProduct["Soybean Oil 1L"], 5).cogs;
    const expectedCogs = expectedRice + expectedOil;
    ctx.expectedInvoices.oneCogs = expectedCogs;
    const response = await s.post(`/api/v1/invoices/${ctx.invoices.one?.id}/complete`, { token: ctx.admin, expect: 200 });
    ctx.invoices.one = response.body;
    s.eq("invoice completed", response.body?.status, "completed");
    s.money("FIFO COGS", response.body?.cost_of_goods, expectedCogs);
    s.money("Rice COGS", response.body?.lines?.find((item) => item.product_name === "Miniket Rice 5kg")?.cost_of_goods, expectedRice);
    s.money("Oil COGS", response.body?.lines?.find((item) => item.product_name === "Soybean Oil 1L")?.cost_of_goods, expectedOil);
  });

  await t.step("11.05", "Editing & deleting completed invoice blocked", async (s) => {
    await s.patch(`/api/v1/invoices/${ctx.invoices.one?.id}`, {
      token: ctx.admin, json: ctx.invoiceBodies.one, expect: 409, errorCode: "invoice_not_draft",
    });
    await s.delete(`/api/v1/invoices/${ctx.invoices.one?.id}`, {
      token: ctx.admin, expect: 409, errorCode: "invoice_not_draft",
    });
  });

  await t.step("11.06", "Editing sold FIFO layer blocked", async (s) => {
    const layer = ctx.layersByProduct["Miniket Rice 5kg"]?.[0];
    await s.patch(`/api/v1/stock/layers/${layer?.id}`, {
      token: ctx.admin, json: { purchase_unit_cost: "401.00" }, expect: 409, errorCode: "layer_locked",
    });
  });

  await t.step("11.07", "Complete INV-2 via Salesman", async (s) => {
    const body = {
      customer_id: ctx.customers["Farida Begum"]?.id,
      lines: [line("Mango Juice 250ml", 24), line("Beauty Soap 100g", 6), line("Potato Chips 50g", 4)],
    };
    ctx.expectedInvoices.two = invoiceOracle(body.lines, 5);
    ctx.expectedInvoices.twoCogs = fifoOracle(ctx.layersByProduct["Mango Juice 250ml"], 24).cogs
      + fifoOracle(ctx.layersByProduct["Beauty Soap 100g"], 6).cogs
      + fifoOracle(ctx.layersByProduct["Potato Chips 50g"], 4).cogs;
    const created = await s.post("/api/v1/invoices", { token: ctx.salesman?.token, json: body, expect: 201 });
    ctx.invoices.two = created.body;
    const completed = await s.post(`/api/v1/invoices/${created.body?.id}/complete`, { token: ctx.salesman?.token, expect: 200 });
    ctx.invoices.two = completed.body;
    s.money("INV-2 total", completed.body?.grand_total, ctx.expectedInvoices.two.grand_total);
    s.money("INV-2 FIFO COGS", completed.body?.cost_of_goods, ctx.expectedInvoices.twoCogs);
  });

  await t.step("11.08", "Complete Walk-in invoice without customer", async (s) => {
    const body = { lines: [line("Red Lentil 1kg", 2), line("Beauty Soap 100g", 1)] };
    ctx.expectedInvoices.three = invoiceOracle(body.lines, 5);
    ctx.expectedInvoices.threeCogs = fifoOracle(ctx.layersByProduct["Red Lentil 1kg"], 2).cogs
      + fifoOracle(ctx.layersByProduct["Beauty Soap 100g"], 1).cogs;
    const created = await s.post("/api/v1/invoices", {
      token: ctx.admin,
      json: body,
      expect: 201,
    });
    ctx.invoices.three = created.body;
    const completed = await s.post(`/api/v1/invoices/${created.body?.id}/complete`, { token: ctx.admin, expect: 200 });
    ctx.invoices.three = completed.body;
    s.eq("Walk-in customer linked", completed.body?.customer?.id, ctx.customers["Walk-in Customer"]?.id);
    s.money("INV-3 grand total", completed.body?.grand_total, ctx.expectedInvoices.three.grand_total);
    s.money("INV-3 COGS", completed.body?.cost_of_goods, ctx.expectedInvoices.threeCogs);
  });

  await t.step("11.09", "Complete Habib's INV-4", async (s) => {
    const body = {
      customer_id: ctx.customers["Habib Traders"]?.id,
      lines: [line("Soybean Oil 1L", 10), line("Red Lentil 1kg", 5)],
    };
    ctx.expectedInvoices.four = invoiceOracle(body.lines, 5);
    ctx.expectedInvoices.fourCogs = fifoOracle(ctx.layersByProduct["Soybean Oil 1L"], 10).cogs
      + fifoOracle(ctx.layersByProduct["Red Lentil 1kg"], 5).cogs;
    const created = await s.post("/api/v1/invoices", {
      token: ctx.admin,
      json: body,
      expect: 201,
    });
    ctx.invoices.four = created.body;
    const completed = await s.post(`/api/v1/invoices/${created.body?.id}/complete`, { token: ctx.admin, expect: 200 });
    ctx.invoices.four = completed.body;
    s.money("INV-4 grand total", completed.body?.grand_total, ctx.expectedInvoices.four.grand_total);
    s.money("INV-4 COGS", completed.body?.cost_of_goods, ctx.expectedInvoices.fourCogs);
  });

  await t.step("11.10", "Full invoice rollback when stock insufficient", async (s) => {
    const before = await s.get(`/api/v1/products/${ctx.products["Potato Chips 50g"]?.id}`, { token: ctx.admin, expect: 200 });
    const created = await s.post("/api/v1/invoices", {
      token: ctx.admin, json: { lines: [line("Potato Chips 50g", 100)] }, expect: 201,
    });
    ctx.invoices.insufficient = created.body;
    const failed = await s.post(`/api/v1/invoices/${created.body?.id}/complete`, {
      token: ctx.admin, expect: 409, errorCode: "insufficient_stock",
    });
    s.money("available quantity in error details", failed.body?.error?.details?.available, 4);
    const after = await s.get(`/api/v1/products/${ctx.products["Potato Chips 50g"]?.id}`, { token: ctx.admin, expect: 200 });
    s.money("stock unchanged", after.body?.stock, before.body?.stock);
  });

  await t.step("11.11", "Delete incomplete draft invoices", async (s) => {
    await s.delete(`/api/v1/invoices/${ctx.invoices.insufficient?.id}`, { token: ctx.admin, expect: 204 });
    const draft = await s.post("/api/v1/invoices", {
      token: ctx.admin, json: { lines: [line("Mango Juice 250ml", 2)] }, expect: 201,
    });
    ctx.invoices.deleteDraft = draft.body;
    await s.delete(`/api/v1/invoices/${draft.body?.id}`, { token: ctx.admin, expect: 204 });
  });

  await t.step("11.12", "Invalid lines, big discount & inactive product rejected", async (s) => {
    await s.post("/api/v1/invoices", {
      token: ctx.admin,
      json: { lines: [{ ...line("Miniket Rice 5kg", 1), line_discount_amount: "9999.00" }] },
      expect: 422,
      errorCode: "discount_too_large",
    });
    await s.post("/api/v1/invoices", { token: ctx.admin, json: { lines: [] }, expect: 422, errorCode: "validation_error" });
    const productId = ctx.products["Mango Juice 250ml"].id;
    await s.patch(`/api/v1/products/${productId}/status`, { token: ctx.admin, json: { status: "inactive" }, expect: 200 });
    await s.post("/api/v1/invoices", {
      token: ctx.admin, json: { lines: [line("Mango Juice 250ml", 1)] }, expect: 422, errorCode: "product_inactive",
    });
    await s.patch(`/api/v1/products/${productId}/status`, { token: ctx.admin, json: { status: "active" }, expect: 200 });
  });

  await t.step("11.13", "Keep Farida's temporary draft invoice", async (s) => {
    const response = await s.post("/api/v1/invoices", {
      token: ctx.admin,
      json: { customer_id: ctx.customers["Farida Begum"]?.id, lines: [line("Beauty Soap 100g", 2)] },
      expect: 201,
    });
    ctx.invoices.draft = response.body;
    s.eq("invoice remains draft", response.body?.status, "draft");
  });

  await t.step("11.14", "Invoice list status, customer & search filters", async (s) => {
    const statusResult = await s.get("/api/v1/invoices?status=completed", { token: ctx.admin, expect: 200 });
    s.truthy("completed filter", statusResult.body?.items?.every((invoice) => invoice.status === "completed"));
    const customerResult = await s.get(`/api/v1/invoices?customer_id=${ctx.customers["Jamal Uddin"]?.id}`, { token: ctx.admin, expect: 200 });
    s.truthy("customer filter", customerResult.body?.items?.some((invoice) => invoice.id === ctx.invoices.one?.id));
    const search = await s.get("/api/v1/invoices?search=INV", { token: ctx.admin, expect: 200 });
    s.truthy("invoice search returns data", search.body?.items?.length > 0);
  });

  await t.step("11.15", "Read invoice details", async (s) => {
    const response = await s.get(`/api/v1/invoices/${ctx.invoices.one?.id}`, { token: ctx.admin, expect: 200 });
    s.eq("invoice id", response.body?.id, ctx.invoices.one?.id);
    s.eq("invoice line count", response.body?.lines?.length, 2);
  });

  await t.step("11.16", "Generate Standard & Thermal PDFs", async (s) => {
    for (const layout of ["standard", "thermal"]) {
      const response = await s.get(`/api/v1/invoices/${ctx.invoices.one?.id}/pdf?layout=${layout}`, {
        token: ctx.admin, expect: 200, responseType: "pdf",
      });
      s.truthy(`${layout} PDF body`, response.raw?.length > 4);
    }
  });
}
