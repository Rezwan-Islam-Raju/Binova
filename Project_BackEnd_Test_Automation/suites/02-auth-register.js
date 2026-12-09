import { demo } from "../data/demo-data.js";
import { ctx } from "../data/context.js";

export async function run(t) {
  await t.step("02.01", "নতুন বিজনেস ও Admin রেজিস্ট্রেশন", async (s) => {
    const response = await s.post("/api/v1/auth/register", {
      json: { name: "Abdur Rahman", email: demo.business.email, password: demo.business.password },
      expect: 201,
    });
    ctx.admin = response.body?.access_token;
    ctx.adminEmail = demo.business.email;
    ctx.tenantId = response.body?.user?.tenant_id;
    s.truthy("Admin access token", ctx.admin);
    s.eq("registered role", response.body?.user?.role, "admin");
  });

  await t.step("02.02", "একই ইমেইলে ডুপ্লিকেট রেজিস্ট্রেশন প্রত্যাখ্যান", async (s) => {
    await s.post("/api/v1/auth/register", {
      json: { name: "Duplicate", email: demo.business.email, password: demo.business.password },
      expect: 409,
      errorCode: "email_taken",
    });
  });

  await t.step("02.03", "ভুল ইমেইল ও ছোট পাসওয়ার্ড যাচাই", async (s) => {
    const response = await s.post("/api/v1/auth/register", {
      json: { name: "", email: "not-an-email", password: "tiny" },
      expect: 422,
      errorCode: "validation_error",
    });
    s.truthy("validation details included", Array.isArray(response.body?.error?.details) && response.body.error.details.length > 0);
  });

  await t.step("02.04", "ভুল পাসওয়ার্ডে লগইন ব্যর্থ", async (s) => {
    await s.post("/api/v1/auth/login", {
      json: { email: demo.business.email, password: "Wrong@2026" },
      expect: 401,
      errorCode: "invalid_credentials",
    });
  });

  await t.step("02.05", "সঠিক পরিচয়ে লগইন", async (s) => {
    const response = await s.post("/api/v1/auth/login", {
      json: { email: demo.business.email, password: demo.business.password },
      expect: 200,
    });
    ctx.admin = response.body?.access_token || ctx.admin;
    s.truthy("positive token expiry", Number(response.body?.expires_in) > 0);
  });

  await t.step("02.06", "লগইন করা Admin-এর প্রোফাইল ও মেনু", async (s) => {
    const response = await s.get("/api/v1/auth/me", { token: ctx.admin, expect: 200 });
    s.eq("Admin role", response.body?.user?.role, "admin");
    s.eq("default menu count", response.body?.menus?.length, 15);
  });

  await t.step("02.07", "অনুপস্থিত ও ভুল টোকেন প্রত্যাখ্যান", async (s) => {
    await s.get("/api/v1/auth/me", { expect: 401, errorCode: "not_authenticated" });
    await s.get("/api/v1/auth/me", { token: "invalid-token", expect: 401, errorCode: "invalid_token" });
  });

  await t.step("02.08", "মাল্টি-টেন্যান্ট পরীক্ষার দ্বিতীয় বিজনেস", async (s) => {
    const response = await s.post("/api/v1/auth/register", {
      json: { name: demo.secondBusiness.name, email: demo.secondBusiness.email, password: demo.secondBusiness.password },
      expect: 201,
    });
    ctx.secondBusiness = { token: response.body?.access_token, tenantId: response.body?.user?.tenant_id };
    s.truthy("second tenant token", ctx.secondBusiness.token);
  });
}
