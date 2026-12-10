"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  DateRangeFilter,
  DeleteButton,
  FilterSelect,
  ListLayout,
  Money,
  SearchInput,
} from "@/components/shared";
import { DataTable, EmptyState, primaryButtonClass, type Column } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { deleteExpense } from "../api";
import type { Expense, ExpenseCategory, ExpensePage } from "../types";
import { ExpenseFormDialog } from "./ExpenseFormDialog";

export function ExpensesView({
  expensesPage,
  categories,
}: {
  expensesPage: ExpensePage;
  categories: ExpenseCategory[];
}) {
  const router = useRouter();
  const [dialogExpense, setDialogExpense] = useState<Expense | null | undefined>(undefined);
  const expenses = expensesPage.items;

  const columns: Column<Expense>[] = [
    {
      key: "title",
      header: "Expense",
      render: (e) => (
        <div>
          <p className="m-0 font-medium text-sb-text">{e.title}</p>
          {e.note ? <p className="m-0 truncate text-[12px] text-sb-muted">{e.note}</p> : null}
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      render: (e) => <span className="text-sb-text-soft">{e.category.name}</span>,
    },
    { key: "date", header: "Date", render: (e) => formatDate(e.expense_date) },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      render: (e) => <Money value={e.amount} />,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (e) => (
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setDialogExpense(e)}
            className="text-[13px] font-medium text-sb-text-soft underline decoration-transparent underline-offset-4 transition hover:text-sb-text hover:decoration-sb-text"
          >
            Edit
          </button>
          <DeleteButton
            title={`Delete ${e.title}?`}
            description={`Delete expense "${e.title}"? This cannot be undone.`}
            onConfirm={async () => {
              await deleteExpense(e.id);
            }}
            onDeleted={() => router.refresh()}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Expenses"
        title="Expenses"
        subtitle="Shop running costs — counted against profit in reports."
        actions={
          <button type="button" onClick={() => setDialogExpense(null)} className={primaryButtonClass}>
            Add expense
          </button>
        }
      />

      <ListLayout
        toolbar={
          <>
            <SearchInput placeholder="Search expenses…" />
            <div className="flex flex-wrap items-center gap-2">
              <FilterSelect
                paramKey="category_id"
                label="Category"
                options={categories.map((c) => ({ value: String(c.id), label: c.name }))}
              />
              <DateRangeFilter />
            </div>
          </>
        }
        isEmpty={expenses.length === 0}
        emptyState={
          <EmptyState
            title="No expenses found"
            description="Record your first expense to start tracking shop costs."
            actionLabel="Add expense"
            onAction={() => setDialogExpense(null)}
          />
        }
        meta={expensesPage.meta}
        noun="expenses"
      >
        <div className="mb-3 border border-sb-border bg-sb-card px-4 py-2.5 text-[13px] text-sb-text">
          Total for filters: <span className="font-semibold tabular-nums"><Money value={expensesPage.total_amount} /></span>
        </div>
        <DataTable columns={columns} rows={expenses} rowKey={(e) => e.id} caption="Expenses" />
      </ListLayout>

      {dialogExpense !== undefined ? (
        <ExpenseFormDialog
          expense={dialogExpense}
          categories={categories}
          onClose={() => {
            setDialogExpense(undefined);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}
