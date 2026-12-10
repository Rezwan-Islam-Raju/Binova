import "server-only";
import { backendFetch } from "@/lib/server/backend";
import type { ListParams } from "@/lib/search-params";
import type { Product, ProductPage } from "../types";

export function getProducts(params: ListParams): Promise<ProductPage> {
  const { filters } = params;
  return backendFetch<ProductPage>("/products", {
    page: params.page,
    per_page: params.per_page,
    search: params.search,
    category_id: filters.category_id,
    status: filters.status,
    low_stock: filters.low_stock,
  });
}

export function getProduct(id: number): Promise<Product> {
  return backendFetch<Product>(`/products/${id}`);
}
