import { ctx } from "../data/context.js";
import { uploadForm } from "../data/files.js";

export async function run(t) {
  await t.step("03.01", "ডিফল্ট বিজনেস সেটিংস পড়া", async (s) => {
    const response = await s.get("/api/v1/business-settings", { token: ctx.admin, expect: 200 });
    s.truthy("settings tenant id", response.body?.tenant_id);
  });

  await t.step("03.02", "বিজনেস সেটিংস সংরক্ষণ ও পুনরায় পড়া", async (s) => {
    const body = {
      business_name: "Rahman General Store",
      email: "rahman.store@gmail.com",
      phone: "01711-234567",
      address: "House 12, Road 3, Mirpur 10, Dhaka",
      vat_percentage: "5.00",
      lowest_quantity: "10.000",
      currency_code: "BDT",
      invoice_type: "standard",
    };
    const saved = await s.put("/api/v1/business-settings", { token: ctx.admin, json: body, expect: 200 });
    s.eq("saved business name", saved.body?.business_name, body.business_name);
    const fetched = await s.get("/api/v1/business-settings", { token: ctx.admin, expect: 200 });
    s.eq("persisted VAT percentage", String(fetched.body?.vat_percentage), body.vat_percentage);
  });

  await t.step("03.03", "অবৈধ VAT প্রত্যাখ্যান", async (s) => {
    await s.put("/api/v1/business-settings", {
      token: ctx.admin,
      json: { business_name: "Invalid", vat_percentage: "150", lowest_quantity: "10", currency_code: "BDT", invoice_type: "standard" },
      expect: 422,
      errorCode: "validation_error",
    });
  });

  await t.step("03.04", "বিজনেস লোগো PNG আপলোড", async (s) => {
    const response = await s.post("/api/v1/business-settings/logo", { token: ctx.admin, body: uploadForm("logo.png"), expect: 200 });
    ctx.logoUrl = response.body?.logo_url;
    s.truthy("uploaded logo URL", ctx.logoUrl);
  });

  await t.step("03.05", "অসমর্থিত লোগো ফাইল প্রত্যাখ্যান", async (s) => {
    await s.post("/api/v1/business-settings/logo", {
      token: ctx.admin,
      body: uploadForm("readme.txt", "text/plain"),
      expect: 415,
      errorCode: "unsupported_file_type",
    });
  });

  await t.step("03.06", "বিজনেস লোগো মুছে ফেলা", async (s) => {
    const response = await s.delete("/api/v1/business-settings/logo", { token: ctx.admin, expect: 200 });
    s.eq("logo removed", response.body?.logo_url, null);
  });

  await t.step("03.07", "PDF পরীক্ষার জন্য লোগো আবার আপলোড", async (s) => {
    const response = await s.post("/api/v1/business-settings/logo", { token: ctx.admin, body: uploadForm("logo.png"), expect: 200 });
    s.truthy("re-uploaded logo URL", response.body?.logo_url);
  });
}
