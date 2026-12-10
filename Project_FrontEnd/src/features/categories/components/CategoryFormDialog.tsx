"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ImageUpload } from "@/components/shared";
import { fieldClass, FormDialog, FormField } from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import {
  createCategory,
  deleteCategoryImage,
  updateCategory,
  uploadCategoryImage,
} from "../api";
import type { Category } from "../types";

export function CategoryFormDialog({
  category,
  onClose,
}: {
  category?: Category | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const isEdit = Boolean(category);
  const [name, setName] = useState(category?.name ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(category?.image_url ?? null);

  const createMut = useMutation((catName: string) => createCategory(catName), {
    success: "Category created.",
    onSuccess: () => onClose(),
  });

  const updateMut = useMutation(
    (catName: string) => updateCategory(category!.id, catName),
    {
      success: "Category updated.",
      onSuccess: () => onClose(),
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
      description={isEdit ? "Rename this category or manage its optional image." : "Add a new product category."}
      busy={activeMut.pending}
      error={activeMut.error}
      submitLabel={isEdit ? "Save category" : "Create category"}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <FormField id="category-name" label="Category name" error={activeMut.fieldErrors.name}>
        <input
          id="category-name"
          name="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(activeMut.fieldErrors.name)}
          placeholder="e.g. Grocery"
          className={fieldClass}
        />
      </FormField>

      {isEdit && category ? (
        <div>
          <p className="m-0 mb-2 font-mono text-[12px] tracking-[0.06em] text-sb-muted uppercase">
            Category image (optional)
          </p>
          <ImageUpload
            imageUrl={imageUrl}
            alt={category.name}
            onUpload={async (file) => {
              const updated = await uploadCategoryImage(category.id, file);
              setImageUrl(updated.image_url);
              router.refresh();
            }}
            onDelete={async () => {
              const updated = await deleteCategoryImage(category.id);
              setImageUrl(updated.image_url);
              router.refresh();
            }}
          />
        </div>
      ) : null}
    </FormDialog>
  );
}
