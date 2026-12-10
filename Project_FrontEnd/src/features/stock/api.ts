import { api } from "@/lib/client/api-client";
import type {
  StockLayer,
  StockLayerCreateInput,
  StockLayerUpdateInput,
} from "./types";

export function createStockLayer(input: StockLayerCreateInput): Promise<StockLayer> {
  return api.post<StockLayer>("/api/stock/layers", input);
}

export function updateStockLayer(id: number, input: StockLayerUpdateInput): Promise<StockLayer> {
  return api.patch<StockLayer>(`/api/stock/layers/${id}`, input);
}

export function deleteStockLayer(id: number): Promise<void> {
  return api.del(`/api/stock/layers/${id}`);
}
