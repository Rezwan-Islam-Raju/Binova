"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { fieldClass, FormDialog, FormField } from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { todayDhaka } from "@/lib/format";
import { createExpense, updateExpense } from "../api";
import type { Expense, ExpenseCategory } from "../types";

export function ExpenseFormDialog({
  expense,
  categories,
  onClose,
}: {
  expense?: Expense | null;
  categories: ExpenseCategory[];
  onClose: () => void;
}) {
  const router = useRouter();
  const isEdit = Boolean(expense);
  const activeCategories = categories.filter((c) => c.status === "active");
  const [categoryId, setCategoryId] = useState(String(expense?.category.id ?? activeCategories[0]?.id ?? ""));
  const [title, setTitle] = useState(expense?.title ?? "");
  const [amount, setAmount] = useState(expense?.amount ?? "");
  const [expenseDate, setExpenseDate] = useState(expense?.expense_date ?? todayDhaka());
  const [note, setNote] = useState(expense?.note ?? "");

  const createMut = useMutation(
    () =>
      createExpense({
        expense_category_id: Number(categoryId),
        title: title.trim(),
        amount: amount.trim(),
        expense_date: expenseDate || null,
        note: note.trim() || null,
      }),
    {
      success: "Expense saved.",
      onSuccess: () => {
        router.refresh();
        onClose();
      },
    },
  );

  const updateMut = useMutation(
    () =>
      updateExpense(expense!.id, {
        expense_category_id: Number(categoryId),
        title: title.trim(),
        amount: amount.trim(),
        expense_date: expenseDate || null,
        note: note.trim() || null,
      }),
    {
      success: "Expense updated.",
      onSuccess: () => {
        router.refresh();
        onClose();
      },
    },
  );

  const activeMut = isEdit ? updateMut : createMut;
  const valid = categoryId && title.trim() && Number(amount) > 0;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (valid) void activeMut.run();
  }

  return (
    <FormDialog
      title={isEdit ? "Edit expense" : "Add expense"}
      description="Record a shop expense — rent, transport, supplies."
      busy={activeMut.pending}
      error={activeMut.error}
      submitLabel={isEdit ? "Save expense" : "Add expense"}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <FormField id="expense-category" label="Category">
        <select
          id="expense-category"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className={fieldClass}
          required
        >
          {activeCategories.length === 0 ? <option value="">No active categories</option> : null}
          {activeCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </FormField>
      <FormField id="expense-title" label="Title">
        <input
          id="expense-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={150}
          required
          className={fieldClass}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="expense-amount" label="Amount">
          <input
            id="expense-amount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            className={fieldClass}
          />
        </FormField>
        <FormField id="expense-date" label="Date">
          <input
            id="expense-date"
            type="date"
            value={expenseDate}
            onChange={(e) => setExpenseDate(e.target.value)}
            className={fieldClass}
          />
        </FormField>
      </div>
      <FormField id="expense-note" label="Note (optional)">
        <textarea
          id="expense-note"
          rows={2}
          maxLength={2000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className={fieldClass}
        />
      </FormField>
    </FormDialog>
  );
}
