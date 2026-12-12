import { demo } from "../data/demo-data.js";
import { ctx } from "../data/context.js";

export async function run(t) {
  await t.step("06.01", "Create product attributes", async (s) => {
    for (const [type, values] of Object.entries(demo.attributes)) {
      ctx.attributes[type] = {};
      for (const name of values) {
        const response = await s.post(`/api/v1/attributes/${type}`, {
          token: ctx.admin, json: { name }, expect: 201,
        });
        ctx.attributes[type][name] = response.body?.id;
      }
    }
  });

  await t.step("06.02", "Case-insensitive duplicate attribute rejected", async (s) => {
    await s.post("/api/v1/attributes/colors", {
      token: ctx.admin, json: { name: "red" }, expect: 409, errorCode: "name_taken",
    });
  });

  await t.step("06.03", "Invalid attribute type rejected", async (s) => {
    await s.post("/api/v1/attributes/flavours", {
      token: ctx.admin, json: { name: "Mango" }, expect: 422, errorCode: "validation_error",
    });
  });

  await t.step("06.04", "Each attribute list & search", async (s) => {
    for (const [type, values] of Object.entries(demo.attributes)) {
      const response = await s.get(`/api/v1/attributes/${type}?search=${encodeURIComponent(values[0])}`, { token: ctx.admin, expect: 200 });
      s.truthy(`${type} search result`, response.body?.some((item) => item.name === values[0]));
    }
  });

  await t.step("06.05", "Rename Purple attribute", async (s) => {
    const response = await s.patch(`/api/v1/attributes/colors/${ctx.attributes.colors.Purple}`, {
      token: ctx.admin, json: { name: "Violet" }, expect: 200,
    });
    s.eq("renamed color", response.body?.name, "Violet");
    ctx.attributes.colors.Violet = ctx.attributes.colors.Purple;
    delete ctx.attributes.colors.Purple;
  });

  await t.step("06.06", "Delete temporary color", async (s) => {
    await s.delete(`/api/v1/attributes/colors/${ctx.attributes.colors.Violet}`, { token: ctx.admin, expect: 204 });
    delete ctx.attributes.colors.Violet;
  });
}
