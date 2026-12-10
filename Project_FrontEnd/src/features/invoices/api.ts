import { api } from "@/lib/client/api-client";
import type {
  InvoiceCreateInput,
  InvoiceDetail,
  InvoicePreviewRequest,
  InvoiceTotals,
  InvoiceUpdateInput,
} from "./types";

export function createInvoice(input: InvoiceCreateInput): Promise<InvoiceDetail> {
  return api.post<InvoiceDetail>("/api/invoices", input);
}

export function updateInvoice(id: number, input: InvoiceUpdateInput): Promise<InvoiceDetail> {
  return api.patch<InvoiceDetail>(`/api/invoices/${id}`, input);
}

export function deleteInvoice(id: number): Promise<void> {
  return api.del(`/api/invoices/${id}`);
}

export function completeInvoice(id: number): Promise<InvoiceDetail> {
  return api.post<InvoiceDetail>(`/api/invoices/${id}/complete`);
}

export function previewInvoice(input: InvoicePreviewRequest): Promise<InvoiceTotals> {
  return api.post<InvoiceTotals>("/api/invoices/preview", input);
}

export function invoicePdfUrl(id: number, layout?: "standard" | "thermal"): string {
  const query = layout ? `?layout=${layout}` : "";
  return `/api/invoices/${id}/pdf${query}`;
}
