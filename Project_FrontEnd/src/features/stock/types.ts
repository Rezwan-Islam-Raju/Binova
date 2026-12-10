import type { components } from "@/types/api";

export type StockItem = components["schemas"]["StockItem"];
export type StockItemPage = components["schemas"]["Page_StockItem_"];
export type StockLayer = components["schemas"]["StockLayerResponse"];
export type StockLayerPage = components["schemas"]["Page_StockLayerResponse_"];
export type StockLayerCreateInput = components["schemas"]["StockLayerCreate"];
export type StockLayerUpdateInput = components["schemas"]["StockLayerUpdate"];
export type ProductRef = components["schemas"]["ProductRef"];
export type StockTab = "stock" | "low";

export function parseStockTab(raw?: string | null): StockTab {
  return raw === "low" ? "low" : "stock";
}
