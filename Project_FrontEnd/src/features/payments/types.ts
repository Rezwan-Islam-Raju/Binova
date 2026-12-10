import type { components } from "@/types/api";

export type PaymentMethod = components["schemas"]["PaymentMethodResponse"];
export type PaymentMethodStatus = PaymentMethod["status"];
export type Payment = components["schemas"]["PaymentResponse"];
export type PaymentPage = components["schemas"]["Page_PaymentResponse_"];
export type PaymentCreateInput = components["schemas"]["PaymentCreate"];
export type PaymentUpdateInput = components["schemas"]["PaymentUpdate"];
export type PaymentInvoiceState = components["schemas"]["PaymentInvoiceState"];
