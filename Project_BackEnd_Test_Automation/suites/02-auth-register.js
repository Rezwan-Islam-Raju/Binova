import { demo } from "../data/demo-data.js";
import { ctx } from "../data/context.js";

export async function run(t) {
  await t.step("02.01", "Register a new business & Admin", async (s) => {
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

  await t.step("02.02", "Duplicate registration with the same email is rejected", async (s) => {
    await s.post("/api/v1/auth/register", {
      json: { name: "Duplicate", email: demo.business.email, password: demo.business.password },
      expect: 409,
      errorCode: "email_taken",
    });
  });

  await t.step("02.03", "Bad email & short password validation", async (s) => {
    const response = await s.post("/api/v1/auth/register", {
      json: { name: "", email: "not-an-email", password: "tiny" },
      expect: 422,
      errorCode: "validation_error",
    });
    s.truthy("validation details included", Array.isArray(response.body?.error?.details) && response.body.error.details.length > 0);
  });

  await t.step("02.04", "Login fails with wrong password", async (s) => {
    await s.post("/api/v1/auth/login", {
      json: { email: demo.business.email, password: "Wrong@2026" },
      expect: 401,
      errorCode: "invalid_credentials",
    });
  });

  await t.step("02.05", "Login with correct credentials", async (s) => {
    const response = await s.post("/api/v1/auth/login", {
      json: { email: demo.business.email, password: demo.business.password },
      expect: 200,
    });
    ctx.admin = response.body?.access_token || ctx.admin;
    s.truthy("positive token expiry", Number(response.body?.expires_in) > 0);
  });

  await t.step("02.06", "Logged-in Admin profile & menus", async (s) => {
    const response = await s.get("/api/v1/auth/me", { token: ctx.admin, expect: 200 });
    s.eq("Admin role", response.body?.user?.role, "admin");
    s.eq("default menu count", response.body?.menus?.length, 15);
  });

  await t.step("02.07", "Missing & wrong tokens rejected", async (s) => {
    await s.get("/api/v1/auth/me", { expect: 401, errorCode: "not_authenticated" });
    await s.get("/api/v1/auth/me", { token: "invalid-token", expect: 401, errorCode: "invalid_token" });
  });

  await t.step("02.08", "Second business for multi-tenant testing", async (s) => {
    const response = await s.post("/api/v1/auth/register", {
      json: { name: demo.secondBusiness.name, email: demo.secondBusiness.email, password: demo.secondBusiness.password },
      expect: 201,
    });
    ctx.secondBusiness = { token: response.body?.access_token, tenantId: response.body?.user?.tenant_id };
    s.truthy("second tenant token", ctx.secondBusiness.token);
  });
}
