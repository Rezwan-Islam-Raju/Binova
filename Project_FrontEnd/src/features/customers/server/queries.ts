import "server-only";
import { backendFetch } from "@/lib/server/backend";
import { toQuery, type ListParams } from "@/lib/search-params";
import type { Page } from "@/types/common";
import type {
  Customer,
  CustomerInvoicePage,
  CustomerPage,
  CustomerPaymentPage,
} from "../types";

function listQuery(params: ListParams): string {
  return toQuery({
    page: params.page,
    per_page: params.per_page,
    search: params.search,
  });
}

export function getCustomers(params: ListParams): Promise<CustomerPage> {
  return backendFetch<CustomerPage>(`/customers?${listQuery(params)}`);
}

export function getDueCustomers(params: ListParams): Promise<CustomerPage> {
  return backendFetch<CustomerPage>(`/customers/due?${listQuery(params)}`);
}

export function getAllCustomers(): Promise<Page<Customer>> {
  return backendFetch<Page<Customer>>("/customers?per_page=100");
}

export function getCustomer(id: number): Promise<Customer> {
  return backendFetch<Customer>(`/customers/${id}`);
}

export function getCustomerInvoices(id: number, params: ListParams): Promise<CustomerInvoicePage> {
  return backendFetch<CustomerInvoicePage>(`/customers/${id}/invoices?${listQuery(params)}`);
}

export function getCustomerPayments(id: number, params: ListParams): Promise<CustomerPaymentPage> {
  return backendFetch<CustomerPaymentPage>(`/customers/${id}/payments?${listQuery(params)}`);
}
