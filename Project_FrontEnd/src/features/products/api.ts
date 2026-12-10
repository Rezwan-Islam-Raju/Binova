import { api } from "@/lib/client/api-client";
import { toQuery } from "@/lib/search-params";
import type {
  Product,
  ProductCreateInput,
  ProductPage,
  ProductStatus,
  ProductUpdateInput,
} from "./types";

export function createProduct(input: ProductCreateInput): Promise<Product> {
  return api.post<Product>("/api/products", input);
}

export function updateProduct(id: number, input: ProductUpdateInput): Promise<Product> {
  return api.patch<Product>(`/api/products/${id}`, input);
}

export function deleteProduct(id: number): Promise<void> {
  return api.del(`/api/products/${id}`);
}

export function reorderProducts(ids: number[]): Promise<Product[]> {
  return api.put<Product[]>("/api/products/reorder", { ids });
}

export function setProductStatus(id: number, status: ProductStatus): Promise<Product> {
  return api.patch<Product>(`/api/products/${id}/status`, { status });
}

export function uploadProductImage(id: number, file: File): Promise<Product> {
  return api.upload<Product>(`/api/products/${id}/image`, file);
}

export function deleteProductImage(id: number): Promise<Product> {
  return api.del<Product>(`/api/products/${id}/image`);
}

export function searchProducts(query: string): Promise<ProductPage> {
  return api.get<ProductPage>(
    `/api/products?${toQuery({ search: query, per_page: 20, status: "active" })}`,
  );
}
