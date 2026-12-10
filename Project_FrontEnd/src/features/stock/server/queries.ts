import "server-only";
import { backendFetch } from "@/lib/server/backend";
import { toQuery, type ListParams } from "@/lib/search-params";
import type { StockItemPage, StockLayerPage } from "../types";

export function getStock(params: ListParams): Promise<StockItemPage> {
  const query = toQuery({
    page: params.page,
    per_page: params.per_page,
    search: params.search,
    category_id: params.filters.category_id,
  });
  return backendFetch<StockItemPage>(`/stock?${query}`);
}

export function getLowStock(params: ListParams): Promise<StockItemPage> {
  const query = toQuery({
    page: params.page,
    per_page: params.per_page,
    search: params.search,
    category_id: params.filters.category_id,
  });
  return backendFetch<StockItemPage>(`/stock/low?${query}`);
}

export function getStockLayers(params: ListParams): Promise<StockLayerPage> {
  const query = toQuery({
    page: params.page,
    per_page: params.per_page,
    search: params.search,
    product_id: params.filters.product_id,
    from: params.from,
    to: params.to,
  });
  return backendFetch<StockLayerPage>(`/stock/layers?${query}`);
}
