import type { components } from "@/types/api";
import type { PageMeta } from "@/types/common";

export type ExpenseCategory = components["schemas"]["ExpenseCategoryResponse"];
export type ExpenseCategoryCreateInput = components["schemas"]["ExpenseCategoryCreate"];
export type ExpenseCategoryUpdateInput = components["schemas"]["ExpenseCategoryUpdate"];
export type Expense = components["schemas"]["ExpenseResponse"];
export type ExpenseCreateInput = components["schemas"]["ExpenseCreate"];
export type ExpenseUpdateInput = components["schemas"]["ExpenseUpdate"];
export type ExpensePage = Omit<components["schemas"]["ExpensePage"], "meta"> & {
  meta: PageMeta;
};
