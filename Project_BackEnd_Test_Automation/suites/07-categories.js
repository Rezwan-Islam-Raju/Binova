import { demo } from "../data/demo-data.js";
import { ctx } from "../data/context.js";
import { uploadForm } from "../data/files.js";

export async function run(t) {
  await t.step("07.01", "ডেমো পণ্যের ক্যাটাগরি তৈরি", async (s) => {
    for (const name of demo.categories) {
      const response = await s.post("/api/v1/categories", { token: ctx.admin, json: { name }, expect: 201 });
      ctx.categories[name] = response.body?.id;
    }
    s.truthy("all six categories created", Object.keys(ctx.categories).length === 6 && Object.values(ctx.categories).every(Boolean));
  });

  await t.step("07.02", "ডুপ্লিকেট ক্যাটাগরি প্রত্যাখ্যান", async (s) => {
    await s.post("/api/v1/categories", { token: ctx.admin, json: { name: "snacks" }, expect: 409, errorCode: "name_taken" });
  });

  await t.step("07.03", "ক্যাটাগরি তালিকা অবস্থান অনুযায়ী", async (s) => {
    const response = await s.get("/api/v1/categories", { token: ctx.admin, expect: 200 });
    s.eq("category count", response.body?.length, 6);
    s.truthy("positions ordered", response.body?.every((item, index, list) => index === 0 || item.position >= list[index - 1].position));
  });

  await t.step("07.04", "კ্যাটাগরির বিস্তারিত পড়া", async (s) => {
    const response = await s.get(`/api/v1/categories/${ctx.categories["Rice & Grains"]}`, { token: ctx.admin, expect: 200 });
    s.eq("category name", response.body?.name, "Rice & Grains");
  });

  await t.step("07.05", "অস্থায়ী ক্যাটাগরি সম্পাদনা", async (s) => {
    const response = await s.patch(`/api/v1/categories/${ctx.categories["Seasonal Items"]}`, {
      token: ctx.admin, json: { name: "Eid Specials" }, expect: 200,
    });
    s.eq("category renamed", response.body?.name, "Eid Specials");
    ctx.categories["Eid Specials"] = ctx.categories["Seasonal Items"];
    delete ctx.categories["Seasonal Items"];
  });

  await t.step("07.06", "ক্যাটাগরির ক্রম পরিবর্তন", async (s) => {
    const ids = Object.values(ctx.categories);
    const response = await s.put("/api/v1/categories/reorder", {
      token: ctx.admin, json: { ids: [ctx.categories.Beverages, ...ids.filter((id) => id !== ctx.categories.Beverages)] }, expect: 200,
    });
    s.eq("reorder response count", response.body?.length, ids.length);
  });

  await t.step("07.07", "ক্যাটাগরি JPG ছবি আপলোড", async (s) => {
    const response = await s.post(`/api/v1/categories/${ctx.categories["Eid Specials"]}/image`, {
      token: ctx.admin, body: uploadForm("category.jpg", "image/jpeg"), expect: 200,
    });
    s.truthy("category image URL", response.body?.image_url);
  });

  await t.step("07.08", "ক্যাটাগরি ছবি মুছে ফেলা", async (s) => {
    const response = await s.delete(`/api/v1/categories/${ctx.categories["Eid Specials"]}/image`, { token: ctx.admin, expect: 200 });
    s.eq("image removed", response.body?.image_url, null);
  });

  await t.step("07.09", "খালি অস্থায়ী ক্যাটাগরি মুছে ফেলা", async (s) => {
    await s.delete(`/api/v1/categories/${ctx.categories["Eid Specials"]}`, { token: ctx.admin, expect: 204 });
    delete ctx.categories["Eid Specials"];
  });
}
