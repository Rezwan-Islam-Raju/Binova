import "server-only";
import { backendFetch } from "@/lib/server/backend";
import type { Category } from "../types";

export function getCategories(search?: string): Promise<Category[]> {
  return backendFetch<Category[]>("/categories", search ? { search } : undefined);
}
