import { ctx } from "../data/context.js";

export async function run(t) {
  await t.step("01.01", "সার্ভার ও ডেটাবেস স্বাস্থ্য", async (s) => {
    const response = await s.get("/health", { expect: 200 });
    ctx.health = response.body;
    s.eq("health status", response.body?.status, "ok");
    s.eq("database status", response.body?.database, "ok");
  });
}
