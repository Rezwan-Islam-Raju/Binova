import { api } from "@/lib/client/api-client";
import type { AttributeItem, AttributeType } from "./types";

export function createAttribute(type: AttributeType, name: string): Promise<AttributeItem> {
  return api.post<AttributeItem>(`/api/attributes/${type}`, { name });
}

export function updateAttribute(type: AttributeType, id: number, name: string): Promise<AttributeItem> {
  return api.patch<AttributeItem>(`/api/attributes/${type}/${id}`, { name });
}

export function deleteAttribute(type: AttributeType, id: number): Promise<void> {
  return api.del(`/api/attributes/${type}/${id}`);
}
