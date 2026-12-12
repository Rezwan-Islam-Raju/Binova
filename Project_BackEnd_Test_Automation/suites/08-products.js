import { demo } from "../data/demo-data.js";
import { ctx } from "../data/context.js";
import { uploadForm } from "../data/files.js";

export async function run(t) {
  await t.step("08.01", "Create seven demo products", async (s) => {
    for (const [index, product] of demo.products.entries()) {
      const body = {
        name: product.name,
        category_id: ctx.categories[product.category],
        unit_id: ctx.attributes.units[product.unit],
        sales_price: product.price,
      };
      const response = await s.post("/api/v1/products", { token: ctx.admin, json: body, expect: 201 });
      ctx.products[product.name] = { ...product, id: response.body?.id, code: response.body?.code };
      s.eq(`${product.name} code`, response.body?.code, `PRD-${String(index + 1).padStart(4, "0")}`);
      s.money(`${product.name} opening stock`, response.body?.stock, 0);
    }
  });

  await t.step("08.02", "Another tenant's category reference rejected", async (s) => {
    await s.post("/api/v1/products", {
      token: ctx.secondBusiness?.token,
      json: { name: "Cross-tenant reference", category_id: ctx.categories["Rice & Grains"], sales_price: "10.00" },
      expect: 422,
      errorCode: "invalid_reference",
    });
  });

  await t.step("08.03", "Product search, category filter & pagination", async (s) => {
    const category = await s.get(`/api/v1/products?category_id=${ctx.categories["Rice & Grains"]}`, { token: ctx.admin, expect: 200 });
    s.truthy("category filter", category.body?.items?.every((item) => item.category?.id === ctx.categories["Rice & Grains"]));
    const search = await s.get("/api/v1/products?search=rice", { token: ctx.admin, expect: 200 });
    s.truthy("product search finds rice", search.body?.items?.some((item) => item.name.includes("Rice")));
    const page = await s.get("/api/v1/products?per_page=3&page=2", { token: ctx.admin, expect: 200 });
    s.eq("page size", page.body?.items?.length, 3);
    s.eq("current page", page.body?.meta?.page, 2);
  });

  await t.step("08.04", "Read product details", async (s) => {
    const product = ctx.products["Miniket Rice 5kg"];
    const response = await s.get(`/api/v1/products/${product.id}`, { token: ctx.admin, expect: 200 });
    s.eq("product code", response.body?.code, product.code);
  });

  await t.step("08.05", "Edit temporary product's price", async (s) => {
    const product = ctx.products["Sample Item"];
    const response = await s.patch(`/api/v1/products/${product.id}`, {
      token: ctx.admin, json: { sales_price: "12.00" }, expect: 200,
    });
    s.money("updated sales price", response.body?.sales_price, 12);
  });

  await t.step("08.06", "Deactivate & reactivate product", async (s) => {
    const product = ctx.products["Sample Item"];
    await s.patch(`/api/v1/products/${product.id}/status`, {
      token: ctx.admin, json: { status: "inactive" }, expect: 200,
    });
    const active = await s.patch(`/api/v1/products/${product.id}/status`, {
      token: ctx.admin, json: { status: "active" }, expect: 200,
    });
    s.eq("product reactivated", active.body?.status, "active");
  });

  await t.step("08.07", "Swap order of first three products", async (s) => {
    const ids = demo.products.slice(0, 3).map((product) => ctx.products[product.name].id).reverse();
    const response = await s.put("/api/v1/products/reorder", { token: ctx.admin, json: { ids }, expect: 200 });
    s.truthy("product reorder acknowledged", typeof response.body?.message === "string");
  });

  await t.step("08.08", "Product image & file size validation", async (s) => {
    const product = ctx.products["Miniket Rice 5kg"];
    const uploaded = await s.post(`/api/v1/products/${product.id}/image`, {
      token: ctx.admin, body: uploadForm("rice.png"), expect: 200,
    });
    s.truthy("product image URL", uploaded.body?.image_url);
    const oversized = new FormData();
    oversized.append("file", new File([Buffer.alloc(3 * 1024 * 1024)], "large.png", { type: "image/png" }));
    await s.post(`/api/v1/products/${product.id}/image`, {
      token: ctx.admin, body: oversized, expect: 413, errorCode: "file_too_large",
    });
  });

  await t.step("08.09", "Delete product image", async (s) => {
    const response = await s.delete(`/api/v1/products/${ctx.products["Miniket Rice 5kg"].id}/image`, {
      token: ctx.admin, expect: 200,
    });
    s.eq("product image removed", response.body?.image_url, null);
  });

  await t.step("08.10", "Delete temporary product without stock", async (s) => {
    await s.delete(`/api/v1/products/${ctx.products["Sample Item"].id}`, { token: ctx.admin, expect: 204 });
  });

  await t.step("08.11", "Prevent deleting a category with products", async (s) => {
    await s.delete(`/api/v1/categories/${ctx.categories["Rice & Grains"]}`, {
      token: ctx.admin, expect: 409, errorCode: "category_has_products",
    });
  });

  await t.step("08.12", "Prevent deleting a used Unit attribute", async (s) => {
    await s.delete(`/api/v1/attributes/units/${ctx.attributes.units.packet}`, {
      token: ctx.admin, expect: 409, errorCode: "attribute_in_use",
    });
  });
}
