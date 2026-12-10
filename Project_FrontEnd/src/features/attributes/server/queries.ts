import "server-only";
import { backendFetch } from "@/lib/server/backend";
import type { AttributeItem, AttributeType } from "../types";

export function getAttributes(type: AttributeType, search?: string): Promise<AttributeItem[]> {
  return backendFetch<AttributeItem[]>(`/attributes/${type}`, search ? { search } : undefined);
}
