import "server-only";
import { backendFetch } from "@/lib/server/backend";
import { toQuery, type ListParams } from "@/lib/search-params";
import type { PaymentMethod, PaymentPage } from "../types";

export function getPaymentMethods(status?: string): Promise<PaymentMethod[]> {
  return backendFetch<PaymentMethod[]>("/payment-methods", status ? { status } : undefined);
}

export function getPayments(params: ListParams): Promise<PaymentPage> {
  const query = toQuery({
    page: params.page,
    per_page: params.per_page,
    search: params.search,
    customer_id: params.filters.customer_id,
    invoice_id: params.filters.invoice_id,
    payment_method_id: params.filters.payment_method_id,
    from: params.from,
    to: params.to,
  });
  return backendFetch<PaymentPage>(`/payments?${query}`);
}
