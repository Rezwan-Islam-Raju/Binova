import "server-only";
import { backendFetch } from "@/lib/server/backend";
import { toQuery, type ListParams } from "@/lib/search-params";
import type { ReturnableItems, ReturnDetail, ReturnPage, WastagePage } from "../types";

export function getReturnableItems(invoiceId: number): Promise<ReturnableItems> {
  return backendFetch<ReturnableItems>(`/invoices/${invoiceId}/returnable-items`);
}

export function getReturns(params: ListParams): Promise<ReturnPage> {
  const query = toQuery({
    page: params.page,
    per_page: params.per_page,
    search: params.search,
    customer_id: params.filters.customer_id,
    invoice_id: params.filters.invoice_id,
    from: params.from,
    to: params.to,
  });
  return backendFetch<ReturnPage>(`/returns?${query}`);
}

export function getReturn(id: number): Promise<ReturnDetail> {
  return backendFetch<ReturnDetail>(`/returns/${id}`);
}

export function getWastage(params: ListParams): Promise<WastagePage> {
  const query = toQuery({
    page: params.page,
    per_page: params.per_page,
    search: params.search,
    product_id: params.filters.product_id,
    from: params.from,
    to: params.to,
  });
  return backendFetch<WastagePage>(`/wastage?${query}`);
}
