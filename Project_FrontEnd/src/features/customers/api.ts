import { api } from "@/lib/client/api-client";
import { toQuery } from "@/lib/search-params";
import type { Customer, CustomerPage } from "./types";

export function searchCustomers(query: string): Promise<CustomerPage> {
  return api.get<CustomerPage>(`/api/customers?${toQuery({ search: query, per_page: 20 })}`);
}

export function createCustomer(input: { name: string; phone?: string | null }): Promise<Customer> {
  return api.post<Customer>("/api/customers", input);
}

export function updateCustomer(
  id: number,
  input: { name?: string | null; phone?: string | null },
): Promise<Customer> {
  return api.patch<Customer>(`/api/customers/${id}`, input);
}

export function deleteCustomer(id: number): Promise<void> {
  return api.del(`/api/customers/${id}`);
}
