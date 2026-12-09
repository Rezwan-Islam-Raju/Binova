import { ctx } from "../data/context.js";
import { shiftDhakaDate } from "../src/dates.js";

export async function run(t) {
  await t.step("13.01", "INV-2-এর ফেরতযোগ্য পণ্য পড়া", async (s) => {
    const response = await s.get(`/api/v1/invoices/${ctx.invoices.two?.id}/returnable-items`, {
      token: ctx.admin, expect: 200,
    });
    ctx.returnableTwo = response.body?.items || [];
    const juice = ctx.returnableTwo.find((item) => item.product_name === "Mango Juice 250ml");
    s.money("Juice returnable quantity", juice?.returnable_quantity, 24);
    s.money("Juice unit return value", juice?.unit_return_value, 31.5);
  });

  await t.step("13.02", "Refund method ছাড়া ফেরত প্রত্যাখ্যান", async (s) => {
    const item = ctx.returnableTwo?.find((row) => row.product_name === "Mango Juice 250ml");
    await s.post("/api/v1/returns", {
      token: ctx.admin,
      json: {
        invoice_id: ctx.invoices.two?.id,
        return_date: shiftDhakaDate(0),
        items: [{ invoice_item_id: item?.invoice_item_id, quantity: "4", return_type: "restock" }],
      },
      expect: 422,
      errorCode: "refund_method_required",
    });
  });

  await t.step("13.02a", "Return preview-এর হিসাব", async (s) => {
    const item = ctx.returnableTwo?.find((row) => row.product_name === "Mango Juice 250ml");
    const response = await s.post("/api/v1/returns/preview", {
      token: ctx.admin,
      json: { invoice_id: ctx.invoices.two?.id, items: [{ invoice_item_id: item?.invoice_item_id, quantity: "4", return_type: "restock" }] },
      expect: 200,
    });
    s.money("preview return value", response.body?.return_value, 126);
    s.money("preview due adjustment", response.body?.due_adjusted_amount, 0);
    s.money("preview refund", response.body?.refund_amount, 126);
  });

  await t.step("13.03", "INV-2-এ চারটি Juice ফেরত ও Cash refund", async (s) => {
    const item = ctx.returnableTwo?.find((row) => row.product_name === "Mango Juice 250ml");
    const response = await s.post("/api/v1/returns", {
      token: ctx.admin,
      json: {
        invoice_id: ctx.invoices.two?.id,
        return_date: shiftDhakaDate(0),
        refund_method_id: ctx.paymentMethods.Cash,
        items: [{ invoice_item_id: item?.invoice_item_id, quantity: "4", return_type: "restock" }],
      },
      expect: 201,
    });
    ctx.returns.restock = response.body;
    s.money("return value", response.body?.return_value, 126);
    s.money("refund amount", response.body?.refund_amount, 126);
    s.eq("invoice payment status after refund", response.body?.invoice?.payment_status, "settled");
  });

  await t.step("13.04", "INV-4 Lentil wastage ও Due সমন্বয়", async (s) => {
    const lentil = ctx.invoices.four?.lines?.find((item) => item.product_name === "Red Lentil 1kg");
    const response = await s.post("/api/v1/returns", {
      token: ctx.admin,
      json: {
        invoice_id: ctx.invoices.four?.id,
        return_date: shiftDhakaDate(0),
        items: [{ invoice_item_id: lentil?.id, quantity: "1", return_type: "wastage" }],
      },
      expect: 201,
    });
    ctx.returns.wastage = response.body;
    s.money("wastage return value", response.body?.return_value, 147);
    s.money("remaining Habib due", response.body?.invoice?.due_amount, 1583);
    s.money("loss amount", response.body?.items?.[0]?.loss_amount, 120);
  });

  await t.step("13.05", "ফেরতযোগ্য সীমার বেশি quantity প্রত্যাখ্যান", async (s) => {
    const lentil = ctx.invoices.four?.lines?.find((item) => item.product_name === "Red Lentil 1kg");
    await s.post("/api/v1/returns", {
      token: ctx.admin,
      json: {
        invoice_id: ctx.invoices.four?.id,
        items: [{ invoice_item_id: lentil?.id, quantity: "10", return_type: "restock" }],
      },
      expect: 422,
      errorCode: "quantity_exceeds_returnable",
    });
  });

  await t.step("13.06", "Draft invoice-এ return নিষিদ্ধ", async (s) => {
    await s.post("/api/v1/returns", {
      token: ctx.admin,
      json: {
        invoice_id: ctx.invoices.draft?.id,
        items: [{ invoice_item_id: ctx.invoices.draft?.lines?.[0]?.id, quantity: "1", return_type: "restock" }],
      },
      expect: 409,
      errorCode: "invoice_not_returnable",
    });
  });

  await t.step("13.07", "Invoice অনুসারে return তালিকা", async (s) => {
    const response = await s.get(`/api/v1/returns?invoice_id=${ctx.invoices.two?.id}`, { token: ctx.admin, expect: 200 });
    s.eq("INV-2 return count", response.body?.items?.length, 1);
  });

  await t.step("13.08", "Return বিস্তারিত ও loss পড়া", async (s) => {
    const response = await s.get(`/api/v1/returns/${ctx.returns.wastage?.id}`, { token: ctx.admin, expect: 200 });
    s.money("return loss in detail", response.body?.items?.[0]?.loss_amount, 120);
  });

  await t.step("13.09", "Wastage তালিকা ও মোট ক্ষতি", async (s) => {
    const response = await s.get("/api/v1/wastage", { token: ctx.admin, expect: 200 });
    s.money("total wastage loss", response.body?.total_loss, 120);
    s.eq("wastage entry count", response.body?.items?.length, 1);
  });
}
