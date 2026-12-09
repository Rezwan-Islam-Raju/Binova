import { ctx } from "../data/context.js";

function flatten(nodes = []) {
  return nodes.flatMap((node) => [node, ...flatten(node.children || [])]);
}

export async function run(t) {
  await t.step("05.01", "মেনু ট্রি লোড", async (s) => {
    const response = await s.get("/api/v1/menus", { token: ctx.admin, expect: 200 });
    ctx.menuNodes = flatten(response.body);
    s.eq("total menu count", ctx.menuNodes.length, 15);
  });

  await t.step("05.02", "রোলভিত্তিক ডিফল্ট মেনু", async (s) => {
    for (const [role, count] of [["salesman", 5], ["manager", 12], ["admin", 15]]) {
      const response = await s.get(`/api/v1/role-default-menus/${role}`, { token: ctx.admin, expect: 200 });
      s.eq(`${role} default menu count`, response.body?.menus?.length, count);
    }
  });

  await t.step("05.03", "Salesman-এর ডিফল্ট মেনু পড়া", async (s) => {
    const response = await s.get(`/api/v1/users/${ctx.salesman?.id}/menus`, { token: ctx.admin, expect: 200 });
    s.eq("salesman menu count", response.body?.menus?.length, 5);
  });

  await t.step("05.04", "ইনভয়েসে ব্যবহারের জন্য product listing এবং অনুমতি পরীক্ষা", async (s) => {
    await s.get("/api/v1/products", { token: ctx.salesman?.token, expect: 200 });
    await s.post("/api/v1/products", {
      token: ctx.salesman?.token,
      json: { name: "Denied product", category_id: 999999, sales_price: "1.00" },
      expect: 403,
      errorCode: "menu_access_denied",
    });
  });

  await t.step("05.05", "Salesman-কে Products মেনু অ্যাক্সেস দেওয়া", async (s) => {
    const productMenu = ctx.menuNodes?.find((node) => node.name === "Products");
    s.truthy("Products menu is present", productMenu?.id);
    const current = await s.get(`/api/v1/users/${ctx.salesman?.id}/menus`, { token: ctx.admin, expect: 200 });
    const menuIds = [...new Set([...(current.body?.menus || []).map((menu) => menu.id), productMenu?.id].filter(Boolean))];
    const saved = await s.put(`/api/v1/users/${ctx.salesman?.id}/menus`, {
      token: ctx.admin, json: { menu_ids: menuIds }, expect: 200,
    });
    s.truthy("Products menu granted", saved.body?.menus?.some((menu) => menu.id === productMenu?.id));
    await s.get("/api/v1/products/999999", { token: ctx.salesman?.token, expect: 404 });
  });

  await t.step("05.06", "অস্তিত্বহীন মেনু আইডি প্রত্যাখ্যান", async (s) => {
    await s.put(`/api/v1/users/${ctx.salesman?.id}/menus`, {
      token: ctx.admin, json: { menu_ids: [2147483647] }, expect: 422, errorCode: "menu_not_found",
    });
  });
}
