import "server-only";
import { backendFetch } from "@/lib/server/backend";
import { toQuery, type ListParams } from "@/lib/search-params";
import type { InvoiceDetail, InvoicePage } from "../types";

export function getInvoices(params: ListParams): Promise<InvoicePage> {
  const query = toQuery({
    page: params.page,
    per_page: params.per_page,
    search: params.search,
    status: params.filters.status,
    payment_status: params.filters.payment_status,
    customer_id: params.filters.customer_id,
    from: params.from,
    to: params.to,
  });
  return backendFetch<InvoicePage>(`/invoices?${query}`);
}

export function getInvoice(id: number): Promise<InvoiceDetail> {
  return backendFetch<InvoiceDetail>(`/invoices/${id}`);
}
