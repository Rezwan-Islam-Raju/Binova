import { demo } from "../data/demo-data.js";
import { ctx } from "../data/context.js";

export async function run(t) {
  await t.step("10.01", "Create four demo customers", async (s) => {
    for (const customer of demo.customers) {
      const response = await s.post("/api/v1/customers", { token: ctx.admin, json: customer, expect: 201 });
      ctx.customers[customer.name] = { ...customer, id: response.body?.id };
      s.money(`${customer.name} opening sale`, response.body?.total_sale, 0);
    }
  });

  await t.step("10.02", "Duplicate phone number rejected", async (s) => {
    await s.post("/api/v1/customers", {
      token: ctx.admin, json: { name: "Duplicate Jamal", phone: demo.customers[0].phone },
      expect: 409, errorCode: "phone_taken",
    });
  });

  await t.step("10.03", "Customer search & Walk-in", async (s) => {
    const search = await s.get("/api/v1/customers?search=farida", { token: ctx.admin, expect: 200 });
    s.truthy("search finds Farida", search.body?.items?.some((item) => item.name === "Farida Begum"));
    const list = await s.get("/api/v1/customers", { token: ctx.admin, expect: 200 });
    const walkIn = list.body?.items?.find((item) => item.is_walk_in);
    s.truthy("Walk-in customer exists", walkIn?.id);
    ctx.customers["Walk-in Customer"] = { id: walkIn?.id, name: walkIn?.name };
  });

  await t.step("10.04", "Read customer details", async (s) => {
    const response = await s.get(`/api/v1/customers/${ctx.customers["Jamal Uddin"]?.id}`, { token: ctx.admin, expect: 200 });
    s.eq("customer name", response.body?.name, "Jamal Uddin");
  });

  await t.step("10.05", "Edit temporary customer's name", async (s) => {
    const response = await s.patch(`/api/v1/customers/${ctx.customers["Test Customer"]?.id}`, {
      token: ctx.admin, json: { name: "Temporary Test Customer" }, expect: 200,
    });
    s.eq("updated customer name", response.body?.name, "Temporary Test Customer");
  });

  await t.step("10.06", "Delete temporary customer", async (s) => {
    await s.delete(`/api/v1/customers/${ctx.customers["Test Customer"]?.id}`, { token: ctx.admin, expect: 204 });
  });

  await t.step("10.07", "Prevent deleting Walk-in customer", async (s) => {
    await s.delete(`/api/v1/customers/${ctx.customers["Walk-in Customer"]?.id}`, {
      token: ctx.admin, expect: 409, errorCode: "walk_in_customer",
    });
  });

  await t.step("10.08", "Default payment method list", async (s) => {
    const response = await s.get("/api/v1/payment-methods", { token: ctx.admin, expect: 200 });
    for (const name of ["Cash", "bKash", "Card"]) s.truthy(`${name} default method`, response.body?.some((method) => method.name === name));
    ctx.paymentMethods = Object.fromEntries(response.body.map((method) => [method.name, method.id]));
  });

  await t.step("10.09", "Create Nagad & temporary Cheque methods", async (s) => {
    for (const name of ["Nagad", "Cheque"]) {
      const response = await s.post("/api/v1/payment-methods", { token: ctx.admin, json: { name }, expect: 201 });
      ctx.paymentMethods[name] = response.body?.id;
    }
  });

  await t.step("10.10", "Edit & deactivate Cheque method", async (s) => {
    const renamed = await s.patch(`/api/v1/payment-methods/${ctx.paymentMethods.Cheque}`, {
      token: ctx.admin, json: { name: "Bank Cheque" }, expect: 200,
    });
    s.eq("payment method renamed", renamed.body?.name, "Bank Cheque");
    const inactive = await s.patch(`/api/v1/payment-methods/${ctx.paymentMethods.Cheque}`, {
      token: ctx.admin, json: { status: "inactive" }, expect: 200,
    });
    s.eq("payment method inactive", inactive.body?.status, "inactive");
  });

  await t.step("10.11", "Delete temporary payment method", async (s) => {
    await s.delete(`/api/v1/payment-methods/${ctx.paymentMethods.Cheque}`, { token: ctx.admin, expect: 204 });
    delete ctx.paymentMethods.Cheque;
  });

  await t.step("10.12", "Salesman cannot create payment method", async (s) => {
    await s.post("/api/v1/payment-methods", {
      token: ctx.salesman?.token, json: { name: "Salesman Method" }, expect: 403, errorCode: "admin_only",
    });
  });
}
