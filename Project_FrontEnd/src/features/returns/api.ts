import { api } from "@/lib/client/api-client";
import type { ReturnCreateInput, ReturnDetail, ReturnPreview, ReturnPreviewRequest } from "./types";

export function createReturn(input: ReturnCreateInput): Promise<ReturnDetail> {
  return api.post<ReturnDetail>("/api/returns", input);
}

export function previewReturn(input: ReturnPreviewRequest): Promise<ReturnPreview> {
  return api.post<ReturnPreview>("/api/returns/preview", input);
}
