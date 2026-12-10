import { api } from "@/lib/client/api-client";
import type { Category } from "./types";

export function createCategory(name: string): Promise<Category> {
  return api.post<Category>("/api/categories", { name });
}

export function updateCategory(id: number, name: string): Promise<Category> {
  return api.patch<Category>(`/api/categories/${id}`, { name });
}

export function deleteCategory(id: number): Promise<void> {
  return api.del(`/api/categories/${id}`);
}

export function reorderCategories(ids: number[]): Promise<Category[]> {
  return api.put<Category[]>("/api/categories/reorder", { ids });
}

export function uploadCategoryImage(id: number, file: File): Promise<Category> {
  return api.upload<Category>(`/api/categories/${id}/image`, file);
}

export function deleteCategoryImage(id: number): Promise<Category> {
  return api.del<Category>(`/api/categories/${id}/image`);
}
