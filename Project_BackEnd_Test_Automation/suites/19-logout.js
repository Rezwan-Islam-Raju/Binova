import { ctx } from "../data/context.js";

export async function run(t) {
  await t.step("19.01", "Admin-এর বর্তমান token দিয়ে logout", async (s) => {
    const response = await s.post("/api/v1/auth/logout", { token: ctx.admin, expect: 200 });
    s.truthy("logout confirmation", response.body?.message);
  });

  await t.step("19.02", "Logout করা token বাতিল", async (s) => {
    await s.get("/api/v1/auth/me", { token: ctx.admin, expect: 401, errorCode: "token_revoked" });
  });
}
