import type { components } from "@/types/api";

export type Invoice = components["schemas"]["InvoiceSummary"];
export type InvoicePage = components["schemas"]["Page_InvoiceSummary_"];
export type InvoiceDetail = components["schemas"]["InvoiceDetail"];
export type InvoiceLineOut = components["schemas"]["InvoiceLineOut"];
export type InvoiceLineIn = components["schemas"]["InvoiceLineIn"];
export type InvoiceCreateInput = components["schemas"]["InvoiceCreate"];
export type InvoiceUpdateInput = components["schemas"]["InvoiceUpdate"];
export type InvoicePreviewRequest = components["schemas"]["InvoicePreviewRequest"];
export type InvoiceTotals = components["schemas"]["InvoiceTotals"];
export type LineTotals = components["schemas"]["LineTotals"];
export type InvoicePaymentOut = components["schemas"]["InvoicePaymentOut"];
export type InvoiceStatus = Invoice["status"];
export type PaymentStatus = Invoice["payment_status"];
