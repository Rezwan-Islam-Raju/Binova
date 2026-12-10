"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { fieldClass, FormDialog, FormField } from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { createExpenseCategory, updateExpenseCategory } from "../api";
import type { ExpenseCategory } from "../types";

export function ExpenseCategoryFormDialog({
  category,
  onClose,
}: {
  category?: ExpenseCategory | null;
  categories: ExpenseCategory[];
  onClose: () => void;
}) {
  const router = useRouter();
  const isEdit = Boolean(category);
  const [name, setName] = useState(category?.name ?? "");

  const createMut = useMutation((catName: string) => createExpenseCategory({ name: catName }), {
    success: "Category created.",
    onSuccess: () => {
      router.refresh();
      onClose();
    },
  });

  const updateMut = useMutation(
    (catName: string) => updateExpenseCategory(category!.id, { name: catName }),
    {
      success: "Category updated.",
      onSuccess: () => {
        router.refresh();
        onClose();
      },
    },
  );

  const activeMut = isEdit ? updateMut : createMut;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void activeMut.run(name.trim());
  }

  return (
    <FormDialog
      title={isEdit ? "Edit category" : "Add category"}
      description={isEdit ? "Rename this expense category or change its status." : "Create a new expense category."}
      busy={activeMut.pending}
      error={activeMut.error}
      submitLabel={isEdit ? "Save category" : "Create category"}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <FormField id="expense-category-name" label="Category name" error={activeMut.fieldErrors.name}>
        <input
          id="expense-category-name"
          name="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          required
          className={fieldClass}
        />
      </FormField>
      {isEdit && category ? (
        <FormField id="expense-category-status" label="Status">
          <select
            id="expense-category-status"
            value={category.status}
            onChange={(e) =>
              void updateExpenseCategory(category.id, {
                status: e.target.value as "active" | "inactive",
              }).then(() => router.refresh())
            }
            className={fieldClass}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </FormField>
      ) : null}
    </FormDialog>
  );
}
