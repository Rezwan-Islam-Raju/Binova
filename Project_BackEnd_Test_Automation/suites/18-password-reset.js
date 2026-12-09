import { config } from "../src/config.js";
import { ctx } from "../data/context.js";
import { demo } from "../data/demo-data.js";
import { readOtp } from "../src/otp.js";
import { sleep } from "../src/dates.js";

export async function run(t) {
  await t.step("18.01", "অজানা ইমেইলের password reset response", async (s) => {
    const response = await s.post("/api/v1/auth/forgot-password", {
      json: { email: `unknown.${demo.run}@stockbin-demo.com` }, expect: 200,
    });
    s.truthy("non-disclosing message", response.body?.message?.includes("If an account exists"));
  });

  if (config.otpSource === "skip") {
    for (const [id, name] of [
      ["18.02", "OTP পাঠানো ও server log থেকে পড়া"],
      ["18.03", "ভুল OTP প্রত্যাখ্যান"],
      ["18.04", "সঠিক OTP যাচাই"],
      ["18.05", "Reset token দিয়ে পাসওয়ার্ড বদল"],
      ["18.06", "Reset token একবারের বেশি ব্যবহার নিষিদ্ধ"],
    ]) {
      await t.step(id, name, async () => {}, { skip: "OTP_SOURCE=skip" });
    }
    return;
  }

  await t.step("18.02", "OTP পাঠানো ও server log থেকে পড়া", async (s) => {
    await s.post("/api/v1/auth/forgot-password", { json: { email: demo.salesman.email }, expect: 200 });
    await sleep(500);
    try {
      ctx.resetOtp = await readOtp({
        backendDir: config.backendDir,
        email: demo.salesman.email,
        source: config.otpSource,
        logFile: config.otpLogFile,
      });
    } catch (error) {
      s.check("OTP log available", false, "four-digit OTP in API logs", error.message);
    }
    s.truthy("OTP read from logs", ctx.resetOtp);
  });

  await t.step("18.03", "ভুল OTP প্রত্যাখ্যান", async (s) => {
    await s.post("/api/v1/auth/verify-otp", {
      json: { email: demo.salesman.email, otp: ctx.resetOtp === "0000" ? "9999" : "0000" },
      expect: 400, errorCode: "otp_invalid",
    });
  });

  await t.step("18.04", "সঠিক OTP থেকে একবার ব্যবহারযোগ্য reset token", async (s) => {
    const response = await s.post("/api/v1/auth/verify-otp", {
      json: { email: demo.salesman.email, otp: ctx.resetOtp }, expect: 200,
    });
    ctx.resetToken = response.body?.reset_token;
    s.truthy("reset token issued", ctx.resetToken);
  });

  await t.step("18.05", "Password reset-এর পর নতুন password-এ লগইন", async (s) => {
    await s.post("/api/v1/auth/reset-password", {
      json: { reset_token: ctx.resetToken, new_password: "SumonReset@2026" }, expect: 200,
    });
    await s.post("/api/v1/auth/login", {
      json: { email: demo.salesman.email, password: "SumonNew@2026" }, expect: 401, errorCode: "invalid_credentials",
    });
    const login = await s.post("/api/v1/auth/login", {
      json: { email: demo.salesman.email, password: "SumonReset@2026" }, expect: 200,
    });
    ctx.salesman.token = login.body?.access_token || ctx.salesman.token;
  });

  await t.step("18.06", "একই reset token দ্বিতীয়বার প্রত্যাখ্যান", async (s) => {
    await s.post("/api/v1/auth/reset-password", {
      json: { reset_token: ctx.resetToken, new_password: "AnotherPassword@2026" },
      expect: 400, errorCode: "reset_token_invalid",
    });
  });
}
