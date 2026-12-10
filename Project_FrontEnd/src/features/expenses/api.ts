import { api } from "@/lib/client/api-client";
import type {
  Expense,
  ExpenseCategory,
  ExpenseCategoryCreateInput,
  ExpenseCategoryUpdateInput,
  ExpenseCreateInput,
  ExpenseUpdateInput,
} from "./types";

export function createExpense(input: ExpenseCreateInput): Promise<Expense> {
  return api.post<Expense>("/api/expenses", input);
}

export function updateExpense(id: number, input: ExpenseUpdateInput): Promise<Expense> {
  return api.patch<Expense>(`/api/expenses/${id}`, input);
}

export function deleteExpense(id: number): Promise<unknown> {
  return api.del(`/api/expenses/${id}`);
}

export function createExpenseCategory(
  input: ExpenseCategoryCreateInput,
): Promise<ExpenseCategory> {
  return api.post<ExpenseCategory>("/api/expense-categories", input);
}

export function updateExpenseCategory(
  id: number,
  input: ExpenseCategoryUpdateInput,
): Promise<ExpenseCategory> {
  return api.patch<ExpenseCategory>(`/api/expense-categories/${id}`, input);
}

export function deleteExpenseCategory(id: number): Promise<unknown> {
  return api.del(`/api/expense-categories/${id}`);
}

export function reorderExpenseCategories(ids: number[]): Promise<unknown> {
  return api.put("/api/expense-categories/reorder", { ids });
}
