import { demo } from "../data/demo-data.js";
import { ctx } from "../data/context.js";

export async function run(t) {
  await t.step("04.01", "সিস্টেমের রোল তালিকা", async (s) => {
    const response = await s.get("/api/v1/roles", { token: ctx.admin, expect: 200 });
    s.eq("role count", response.body?.length, 3);
  });

  await t.step("04.02", "Manager, Salesman ও অস্থায়ী Salesman তৈরি", async (s) => {
    for (const [key, user, role] of [
      ["manager", demo.manager, "manager"],
      ["salesman", demo.salesman, "salesman"],
      ["temporaryUser", demo.temporaryUser, "salesman"],
    ]) {
      const response = await s.post("/api/v1/users", {
        token: ctx.admin,
        json: { ...user, role },
        expect: 201,
      });
      ctx[key] = { ...user, id: response.body?.id, role };
      s.truthy(`${role} id created`, ctx[key].id);
      if (key !== "temporaryUser") {
        const login = await s.post("/api/v1/auth/login", {
          json: { email: user.email, password: user.password },
          expect: 200,
        });
        ctx[key].token = login.body?.access_token;
        s.truthy(`${role} login token`, ctx[key].token);
      }
    }
  });

  await t.step("04.03", "একই ইমেইলে ইউজার তৈরি প্রত্যাখ্যান", async (s) => {
    await s.post("/api/v1/users", {
      token: ctx.admin,
      json: { ...demo.manager, role: "manager" },
      expect: 409,
      errorCode: "email_taken",
    });
  });

  await t.step("04.04", "ইউজার তালিকার role ও search ফিল্টার", async (s) => {
    const filtered = await s.get("/api/v1/users?role=salesman", { token: ctx.admin, expect: 200 });
    s.truthy("salesman filter applied", filtered.body?.items?.every((user) => user.role === "salesman"));
    const search = await s.get("/api/v1/users?search=karim", { token: ctx.admin, expect: 200 });
    s.truthy("search finds Karim", search.body?.items?.some((user) => user.id === ctx.manager?.id));
    s.truthy("pagination metadata", Number.isInteger(search.body?.meta?.total));
  });

  await t.step("04.05", "একজন ইউজার পড়া", async (s) => {
    const response = await s.get(`/api/v1/users/${ctx.manager?.id}`, { token: ctx.admin, expect: 200 });
    s.eq("manager name", response.body?.name, demo.manager.name);
  });

  await t.step("04.06", "অস্থায়ী ইউজারের নাম সম্পাদনা", async (s) => {
    const response = await s.patch(`/api/v1/users/${ctx.temporaryUser?.id}`, {
      token: ctx.admin, json: { name: "Nadia Temporary" }, expect: 200,
    });
    s.eq("updated user name", response.body?.name, "Nadia Temporary");
  });

  await t.step("04.07", "ইউজার নিষ্ক্রিয় ও লগইন বন্ধ", async (s) => {
    const response = await s.patch(`/api/v1/users/${ctx.temporaryUser?.id}/status`, {
      token: ctx.admin, json: { status: "inactive" }, expect: 200,
    });
    s.eq("status inactive", response.body?.status, "inactive");
    await s.post("/api/v1/auth/login", {
      json: { email: demo.temporaryUser.email, password: demo.temporaryUser.password },
      expect: 403,
      errorCode: "user_inactive",
    });
  });

  await t.step("04.08", "নিজের অ্যাকাউন্ট নিষ্ক্রিয় করা যাবে না", async (s) => {
    await s.patch(`/api/v1/users/${ctx.tenantId ? (await s.get("/api/v1/auth/me", { token: ctx.admin, expect: 200 })).body?.user?.id : 0}/status`, {
      token: ctx.admin, json: { status: "inactive" }, expect: 409, errorCode: "cannot_change_self",
    });
  });

  await t.step("04.09", "অস্থায়ী ইউজার মুছে ফেলা", async (s) => {
    await s.delete(`/api/v1/users/${ctx.temporaryUser?.id}`, { token: ctx.admin, expect: 204 });
    await s.get(`/api/v1/users/${ctx.temporaryUser?.id}`, { token: ctx.admin, expect: 404 });
  });

  await t.step("04.10", "Salesman নিজের প্রোফাইল পড়ে", async (s) => {
    const response = await s.get("/api/v1/users/me", { token: ctx.salesman?.token, expect: 200 });
    s.eq("salesman identity", response.body?.id, ctx.salesman?.id);
  });

  await t.step("04.11", "Salesman নিজের নাম সম্পাদনা করে", async (s) => {
    const response = await s.patch("/api/v1/users/me", {
      token: ctx.salesman?.token, json: { name: "Sumon Ahmed Updated" }, expect: 200,
    });
    s.eq("profile name updated", response.body?.name, "Sumon Ahmed Updated");
  });

  await t.step("04.12", "ভুল বর্তমান পাসওয়ার্ড প্রত্যাখ্যান", async (s) => {
    await s.post("/api/v1/users/me/change-password", {
      token: ctx.salesman?.token,
      json: { current_password: "Wrong@2026", new_password: "SumonNew@2026" },
      expect: 400,
      errorCode: "wrong_password",
    });
  });

  await t.step("04.13", "Salesman পাসওয়ার্ড পরিবর্তন ও পুনরায় লগইন", async (s) => {
    await s.post("/api/v1/users/me/change-password", {
      token: ctx.salesman?.token,
      json: { current_password: demo.salesman.password, new_password: "SumonNew@2026" },
      expect: 200,
    });
    await s.post("/api/v1/auth/login", {
      json: { email: demo.salesman.email, password: demo.salesman.password },
      expect: 401,
      errorCode: "invalid_credentials",
    });
    const login = await s.post("/api/v1/auth/login", {
      json: { email: demo.salesman.email, password: "SumonNew@2026" }, expect: 200,
    });
    ctx.salesman.token = login.body?.access_token || ctx.salesman.token;
    s.truthy("new password token", ctx.salesman.token);
  });

  await t.step("04.14", "Salesman Admin-only user API ব্যবহার করতে পারে না", async (s) => {
    await s.get("/api/v1/users", { token: ctx.salesman?.token, expect: 403, errorCode: "admin_only" });
  });
}
