"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { DeleteButton, SearchInput, SortableList } from "@/components/shared";
import { EmptyState, primaryButtonClass, secondaryButtonClass } from "@/components/ui";
import { deleteExpenseCategory, reorderExpenseCategories } from "../api";
import type { ExpenseCategory } from "../types";
import { ExpenseCategoryFormDialog } from "./ExpenseCategoryFormDialog";

export function ExpenseCategoriesView({
  categories,
  hasSearch,
}: {
  categories: ExpenseCategory[];
  hasSearch: boolean;
}) {
  const router = useRouter();
  const [dialogCategory, setDialogCategory] = useState<ExpenseCategory | null | undefined>(undefined);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Expenses"
        title="Expense categories"
        subtitle="Drag to reorder. Inactive categories stay on old expenses but can't be picked for new ones."
        actions={
          <button type="button" onClick={() => setDialogCategory(null)} className={primaryButtonClass}>
            Add category
          </button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput placeholder="Search categories…" />
        {hasSearch ? (
          <p className="m-0 text-xs text-sb-muted">Clear search to reorder categories.</p>
        ) : null}
      </div>

      {categories.length === 0 ? (
        <EmptyState
          title="No expense categories found"
          description="Create your first expense category to start recording expenses."
          actionLabel="Add category"
          onAction={() => setDialogCategory(null)}
        />
      ) : (
        <SortableList
          items={categories}
          getId={(c) => c.id}
          disabled={hasSearch}
          label="Expense categories"
          onReorder={async (ids) => {
            await reorderExpenseCategories(ids);
            router.refresh();
          }}
          renderItem={(category) => (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="min-w-0">
                  <p className="m-0 truncate font-medium text-sb-text">{category.name}</p>
                  <p className="m-0 font-mono text-[11px] text-sb-muted uppercase">
                    Position #{category.position} · {category.status}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDialogCategory(category)}
                  className={secondaryButtonClass}
                >
                  Edit
                </button>
                <DeleteButton
                  title={`Delete ${category.name}?`}
                  description={`Delete expense category "${category.name}"? Categories used by expenses cannot be deleted.`}
                  onConfirm={async () => {
                    await deleteExpenseCategory(category.id);
                  }}
                />
              </div>
            </div>
          )}
        />
      )}

      {dialogCategory !== undefined ? (
        <ExpenseCategoryFormDialog
          category={dialogCategory}
          categories={categories}
          onClose={() => {
            setDialogCategory(undefined);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}

