import type { components } from "@/types/api";

export type Customer = components["schemas"]["CustomerResponse"];
export type CustomerPage = components["schemas"]["Page_CustomerResponse_"];
export type CustomerInvoiceSummary = components["schemas"]["CustomerInvoiceSummary"];
export type CustomerInvoicePage = components["schemas"]["Page_CustomerInvoiceSummary_"];
export type CustomerPaymentSummary = components["schemas"]["CustomerPaymentSummary"];
export type CustomerPaymentPage = components["schemas"]["Page_CustomerPaymentSummary_"];
export type CustomerTab = "all" | "due";

export function parseCustomerTab(raw?: string | null): CustomerTab {
  return raw === "due" ? "due" : "all";
}
