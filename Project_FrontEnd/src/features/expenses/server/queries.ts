import "server-only";
import { backendFetch } from "@/lib/server/backend";
import { toQuery, type ListParams } from "@/lib/search-params";
import type { ExpenseCategory, ExpensePage } from "../types";

export function getExpenseCategories(status?: string): Promise<ExpenseCategory[]> {
  const query = toQuery({ status });
  return backendFetch<ExpenseCategory[]>(`/expense-categories${query ? `?${query}` : ""}`);
}

export function getExpenses(params: ListParams): Promise<ExpensePage> {
  const query = toQuery({
    page: params.page,
    per_page: params.per_page,
    search: params.search,
    category_id: params.filters.category_id,
    from: params.from,
    to: params.to,
  });
  return backendFetch<ExpensePage>(`/expenses?${query}`);
}
