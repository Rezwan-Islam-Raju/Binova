import { ctx } from "../data/context.js";

export async function run(t) {
  await t.step("17.01", "404 on another tenant's record IDs", async (s) => {
    const requests = [
      ["/api/v1/invoices/" + ctx.invoices.one?.id, "invoice"],
      ["/api/v1/products/" + ctx.products["Miniket Rice 5kg"]?.id, "product"],
      ["/api/v1/customers/" + ctx.customers["Jamal Uddin"]?.id, "customer"],
      ["/api/v1/payments/" + ctx.payments.first?.id, "payment"],
      ["/api/v1/returns/" + ctx.returns.restock?.id, "return"],
      ["/api/v1/expenses/" + ctx.expenses["November shop rent"]?.id, "expense"],
      ["/api/v1/stock/layers/" + ctx.layersByProduct["Miniket Rice 5kg"]?.[0]?.id, "stock layer"],
      ["/api/v1/users/" + ctx.manager?.id, "user"],
    ];
    for (const [path, name] of requests) {
      await s.get(path, { token: ctx.secondBusiness?.token, expect: 404 });
    }
    s.eq("tenant isolation requests exercised", requests.length, 8);
  });

  await t.step("17.02", "Second tenant's lists limited to own data", async (s) => {
    const invoices = await s.get("/api/v1/invoices", { token: ctx.secondBusiness?.token, expect: 200 });
    s.eq("second tenant invoice list empty", invoices.body?.meta?.total, 0);
    const products = await s.get("/api/v1/products", { token: ctx.secondBusiness?.token, expect: 200 });
    s.eq("second tenant product list empty", products.body?.meta?.total, 0);
    const customers = await s.get("/api/v1/customers", { token: ctx.secondBusiness?.token, expect: 200 });
    s.eq("only Walk-in customer is present", customers.body?.meta?.total, 1);
  });

  await t.step("17.03", "Another tenant's product ID rejected in invoice", async (s) => {
    await s.post("/api/v1/invoices", {
      token: ctx.secondBusiness?.token,
      json: { lines: [{ product_id: ctx.products["Miniket Rice 5kg"]?.id, quantity: "1" }] },
      expect: 422,
      errorCode: "invalid_reference",
    });
  });

  await t.step("17.04", "Salesman has no access to admin-only business routes", async (s) => {
    await s.get("/api/v1/expenses", { token: ctx.salesman?.token, expect: 403 });
    await s.get("/api/v1/reports/sales", { token: ctx.salesman?.token, expect: 403 });
    await s.get("/api/v1/stock", { token: ctx.salesman?.token, expect: 403 });
    await s.put("/api/v1/business-settings", {
      token: ctx.salesman?.token,
      json: { business_name: "Attempt", vat_percentage: "5", lowest_quantity: "10", currency_code: "BDT", invoice_type: "standard" },
      expect: 403,
    });
  });

  await t.step("17.05", "Token required on multiple protected endpoints", async (s) => {
    await s.get("/api/v1/products", { expect: 401 });
    await s.get("/api/v1/business-settings", { expect: 401 });
    await s.get("/api/v1/invoices", { expect: 401 });
  });
}
