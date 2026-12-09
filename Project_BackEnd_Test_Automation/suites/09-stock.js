import { demo } from "../data/demo-data.js";
import { ctx } from "../data/context.js";
import { shiftDhakaDate } from "../src/dates.js";

export async function run(t) {
  await t.step("09.01", "FIFO স্টক লেয়ার তৈরি", async (s) => {
    ctx.layersByProduct = {};
    for (const product of demo.products.filter((item) => item.layers.length)) {
      ctx.layersByProduct[product.name] = [];
      for (const [quantity, unitCost, offset] of product.layers) {
        const response = await s.post("/api/v1/stock/layers", {
          token: ctx.admin,
          json: {
            product_id: ctx.products[product.name].id,
            purchase_unit_cost: unitCost.toFixed(2),
            quantity: quantity.toFixed(3),
            stock_date: shiftDhakaDate(offset),
          },
          expect: 201,
        });
        ctx.layersByProduct[product.name].push(response.body);
        s.money(`${product.name} layer remaining quantity`, response.body?.remaining_quantity, quantity);
        s.eq(`${product.name} layer unlocked`, response.body?.is_locked, false);
      }
    }
    const temporary = await s.post("/api/v1/stock/layers", {
      token: ctx.admin,
      json: {
        product_id: ctx.products["Red Lentil 1kg"].id,
        purchase_unit_cost: "118.00",
        quantity: "5.000",
        stock_date: shiftDhakaDate(-1),
      },
      expect: 201,
    });
    ctx.temporaryLayer = temporary.body;
  });

  await t.step("09.02", "শূন্য পরিমাণের স্টক লেয়ার প্রত্যাখ্যান", async (s) => {
    await s.post("/api/v1/stock/layers", {
      token: ctx.admin,
      json: { product_id: ctx.products["Miniket Rice 5kg"].id, purchase_unit_cost: "400.00", quantity: "0", stock_date: shiftDhakaDate(0) },
      expect: 422,
      errorCode: "validation_error",
    });
  });

  await t.step("09.03", "পণ্যের FIFO লেয়ার তালিকা", async (s) => {
    const response = await s.get(`/api/v1/stock/layers?product_id=${ctx.products["Miniket Rice 5kg"].id}`, {
      token: ctx.admin, expect: 200,
    });
    s.eq("rice layer count", response.body?.items?.length, 2);
    s.truthy("newest layer first", response.body?.items?.[0]?.stock_date >= response.body?.items?.[1]?.stock_date);
  });

  await t.step("09.04", "একটি স্টক লেয়ার পড়া", async (s) => {
    const layer = ctx.layersByProduct["Miniket Rice 5kg"]?.[0];
    const response = await s.get(`/api/v1/stock/layers/${layer?.id}`, { token: ctx.admin, expect: 200 });
    s.eq("layer id", response.body?.id, layer?.id);
  });

  await t.step("09.05", "অস্থায়ী লেয়ারের পরিমাণ ৫ থেকে ৬", async (s) => {
    const response = await s.patch(`/api/v1/stock/layers/${ctx.temporaryLayer?.id}`, {
      token: ctx.admin, json: { quantity: "6.000" }, expect: 200,
    });
    s.money("updated layer quantity", response.body?.quantity, 6);
  });

  await t.step("09.06", "অস্থায়ী FIFO லేయার মুছে ফেলা", async (s) => {
    await s.delete(`/api/v1/stock/layers/${ctx.temporaryLayer?.id}`, { token: ctx.admin, expect: 204 });
  });

  await t.step("09.07", "সব পণ্যের স্টক পড়া", async (s) => {
    const response = await s.get("/api/v1/stock", { token: ctx.admin, expect: 200 });
    for (const product of demo.products.filter((item) => item.layers.length)) {
      const actual = response.body?.items?.find((item) => item.product_id === ctx.products[product.name].id);
      const expected = product.layers.reduce((total, layer) => total + layer[0], 0);
      s.money(`${product.name} stock`, actual?.stock, expected);
    }
  });

  await t.step("09.08", "লো-স্টক তালিকায় Potato Chips", async (s) => {
    const response = await s.get("/api/v1/stock/low", { token: ctx.admin, expect: 200 });
    s.truthy("chips is low stock", response.body?.items?.some((item) => item.name === "Potato Chips 50g"));
    s.truthy("only chips is low stock", response.body?.items?.every((item) => item.name === "Potato Chips 50g"));
  });
}
