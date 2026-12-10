import type { components } from "@/types/api";
import type { PageMeta } from "@/types/common";

export type ReturnableItems = components["schemas"]["ReturnableItemsResponse"];
export type ReturnableItem = components["schemas"]["ReturnableItem"];
export type ReturnSummary = components["schemas"]["ReturnSummary"];
export type ReturnPage = components["schemas"]["Page_ReturnSummary_"];
export type ReturnDetail = components["schemas"]["ReturnDetail"];
export type ReturnItemOut = components["schemas"]["ReturnItemOut"];
export type ReturnItemIn = components["schemas"]["ReturnItemIn"];
export type ReturnCreateInput = components["schemas"]["ReturnCreate"];
export type ReturnPreviewRequest = components["schemas"]["ReturnPreviewRequest"];
export type ReturnPreview = components["schemas"]["ReturnPreview"];
export type ReturnType = ReturnItemIn["return_type"];
export type WastageItem = components["schemas"]["WastageItem"];
export type WastagePage = Omit<components["schemas"]["WastagePage"], "meta"> & {
  meta: PageMeta;
};
