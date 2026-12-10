import "server-only";
import { backendFetch } from "@/lib/server/backend";
import { toQuery } from "@/lib/search-params";
import type {
  DashboardSummary,
  DueCustomer,
  LowStockItem,
  RecentExpense,
  RecentInvoice,
  ReportResponse,
} from "../types";

function periodQuery(period?: string, from?: string, to?: string): string {
  return toQuery({ period, from, to });
}

export function getDashboardSummary(period?: string, from?: string, to?: string): Promise<DashboardSummary> {
  return backendFetch<DashboardSummary>(`/dashboard/summary?${periodQuery(period, from, to)}`);
}

export function getLowStock(): Promise<LowStockItem[]> {
  return backendFetch<LowStockItem[]>("/dashboard/low-stock");
}

export function getRecentInvoices(): Promise<RecentInvoice[]> {
  return backendFetch<RecentInvoice[]>("/dashboard/recent-invoices");
}

export function getDueCustomers(): Promise<DueCustomer[]> {
  return backendFetch<DueCustomer[]>("/dashboard/due-customers");
}

export function getRecentExpenses(): Promise<RecentExpense[]> {
  return backendFetch<RecentExpense[]>("/dashboard/recent-expenses");
}

const REPORTS = ["sales", "profit-loss", "due", "stock", "expenses"] as const;
export type ReportKey = (typeof REPORTS)[number];
export const REPORT_KEYS = REPORTS;

export function getReport(
  report: ReportKey,
  period?: string,
  from?: string,
  to?: string,
  format?: string,
): Promise<ReportResponse> {
  const query = periodQuery(period, from, to) + (format ? `&format=${format}` : "");
  return backendFetch<ReportResponse>(`/reports/${report}?${query}`);
}
