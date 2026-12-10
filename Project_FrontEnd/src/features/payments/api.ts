import { api } from "@/lib/client/api-client";
import { toQuery } from "@/lib/search-params";
import type {
  Payment,
  PaymentCreateInput,
  PaymentMethod,
  PaymentMethodStatus,
  PaymentPage,
  PaymentUpdateInput,
} from "./types";

export function createPaymentMethod(name: string): Promise<PaymentMethod> {
  return api.post<PaymentMethod>("/api/payment-methods", { name });
}

export function updatePaymentMethod(
  id: number,
  input: { name?: string | null; status?: PaymentMethodStatus | null },
): Promise<PaymentMethod> {
  return api.patch<PaymentMethod>(`/api/payment-methods/${id}`, input);
}

export function deletePaymentMethod(id: number): Promise<void> {
  return api.del(`/api/payment-methods/${id}`);
}

export function createPayment(input: PaymentCreateInput): Promise<Payment> {
  return api.post<Payment>("/api/payments", input);
}

export function updatePayment(id: number, input: PaymentUpdateInput): Promise<Payment> {
  return api.patch<Payment>(`/api/payments/${id}`, input);
}

export function deletePayment(id: number): Promise<void> {
  return api.del(`/api/payments/${id}`);
}

export function searchPayments(query: string): Promise<PaymentPage> {
  return api.get<PaymentPage>(`/api/payments?${toQuery({ search: query, per_page: 20 })}`);
}
