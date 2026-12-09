import { ctx } from "../data/context.js";
import { shiftDhakaDate } from "../src/dates.js";

export async function run(t) {
  const categories = [
    "Shop Rent", "Electricity Bill", "Staff Salary", "Transport", "Miscellaneous",
  ];

  await t.step("14.01", "পাঁচটি খরচের ক্যাটাগরি তৈরি", async (s) => {
    for (const name of categories) {
      const response = await s.post("/api/v1/expense-categories", {
        token: ctx.admin, json: { name }, expect: 201,
      });
      ctx.expenseCategories[name] = response.body?.id;
    }
  });

  await t.step("14.02", "সব ও active খরচের ক্যাটাগরি পড়া", async (s) => {
    const all = await s.get("/api/v1/expense-categories", { token: ctx.admin, expect: 200 });
    s.eq("expense category count", all.body?.length, 5);
    const active = await s.get("/api/v1/expense-categories?status=active", { token: ctx.admin, expect: 200 });
    s.eq("active expense category count", active.body?.length, 5);
  });

  await t.step("14.03", "খরচের ক্যাটাগরির ক্রম পরিবর্তন", async (s) => {
    const ids = Object.values(ctx.expenseCategories);
    const response = await s.put("/api/v1/expense-categories/reorder", {
      token: ctx.admin, json: { ids: [ctx.expenseCategories["Shop Rent"], ...ids.filter((id) => id !== ctx.expenseCategories["Shop Rent"])] }, expect: 200,
    });
    s.eq("expense reorder response count", response.body?.length, ids.length);
  });

  await t.step("14.04", "Transport inactive হলে expense আটকে যায়", async (s) => {
    await s.patch(`/api/v1/expense-categories/${ctx.expenseCategories.Transport}`, {
      token: ctx.admin, json: { status: "inactive" }, expect: 200,
    });
    await s.post("/api/v1/expenses", {
      token: ctx.admin,
      json: { expense_category_id: ctx.expenseCategories.Transport, title: "Inactive transport", amount: "20.00" },
      expect: 422, errorCode: "category_inactive",
    });
    await s.patch(`/api/v1/expense-categories/${ctx.expenseCategories.Transport}`, {
      token: ctx.admin, json: { status: "active" }, expect: 200,
    });
  });

  await t.step("14.05", "আজ ও গতকালের ডেমো খরচ তৈরি", async (s) => {
    const entries = [
      ["Shop Rent", "November shop rent", "15000.00", shiftDhakaDate(0), ctx.admin],
      ["Electricity Bill", "DESCO prepaid recharge", "2350.50", shiftDhakaDate(0), ctx.admin],
      ["Transport", "Rice delivery van", "450.00", shiftDhakaDate(-1), ctx.manager?.token],
      ["Miscellaneous", "Tea & snacks", "120.00", shiftDhakaDate(0), ctx.admin],
    ];
    for (const [category, title, amount, expenseDate, token] of entries) {
      const response = await s.post("/api/v1/expenses", {
        token,
        json: {
          expense_category_id: ctx.expenseCategories[category],
          title,
          amount,
          expense_date: expenseDate,
        },
        expect: 201,
      });
      ctx.expenses[title] = response.body;
    }
  });

  await t.step("14.06", "তারিখ ও ক্যাটাগরি ফিল্টারে expense যোগফল", async (s) => {
    const today = shiftDhakaDate(0);
    const response = await s.get(`/api/v1/expenses?from=${today}&to=${today}`, { token: ctx.admin, expect: 200 });
    s.money("today expense total before temporary removal", response.body?.total_amount, 17470.5);
    const category = await s.get(`/api/v1/expenses?category_id=${ctx.expenseCategories["Shop Rent"]}`, { token: ctx.admin, expect: 200 });
    s.truthy("category filter finds rent", category.body?.items?.some((expense) => expense.title === "November shop rent"));
  });

  await t.step("14.07", "একটি expense বিস্তারিত পড়া", async (s) => {
    const expense = ctx.expenses["November shop rent"];
    const response = await s.get(`/api/v1/expenses/${expense?.id}`, { token: ctx.admin, expect: 200 });
    s.money("rent amount", response.body?.amount, 15000);
  });

  await t.step("14.08", "অস্থায়ী expense ১২০ থেকে ১৫০ সম্পাদনা", async (s) => {
    const expense = ctx.expenses["Tea & snacks"];
    const response = await s.patch(`/api/v1/expenses/${expense?.id}`, {
      token: ctx.admin, json: { amount: "150.00" }, expect: 200,
    });
    s.money("updated temporary expense", response.body?.amount, 150);
    ctx.expenses["Tea & snacks"] = response.body;
  });

  await t.step("14.09", "অস্থায়ী expense মুছে ফেলা", async (s) => {
    await s.delete(`/api/v1/expenses/${ctx.expenses["Tea & snacks"]?.id}`, { token: ctx.admin, expect: 204 });
  });

  await t.step("14.10", "খালি category মুছুন, ব্যবহৃত category মুছতে বাধা", async (s) => {
    await s.delete(`/api/v1/expense-categories/${ctx.expenseCategories.Miscellaneous}`, { token: ctx.admin, expect: 204 });
    await s.delete(`/api/v1/expense-categories/${ctx.expenseCategories["Shop Rent"]}`, {
      token: ctx.admin, expect: 409, errorCode: "category_has_expenses",
    });
  });

  await t.step("14.11", "খরচের রেকর্ড থাকা Manager মুছতে বাধা", async (s) => {
    await s.delete(`/api/v1/users/${ctx.manager?.id}`, {
      token: ctx.admin, expect: 409, errorCode: "user_has_records",
    });
  });
}
