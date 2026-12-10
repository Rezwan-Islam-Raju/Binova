"use client";

import { Folder, Pencil, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { DeleteButton, normalizeUploadUrl, SearchInput, SortableList } from "@/components/shared";
import { EmptyState, primaryButtonClass, secondaryButtonClass } from "@/components/ui";
import { deleteCategory, reorderCategories } from "../api";
import type { Category } from "../types";
import { CategoryFormDialog } from "./CategoryFormDialog";

export function CategoriesView({
  categories,
  hasSearch,
}: {
  categories: Category[];
  hasSearch: boolean;
}) {
  const router = useRouter();
  const [dialogCategory, setDialogCategory] = useState<Category | null | undefined>(undefined);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Product catalog"
        title="Categories"
        subtitle="Organize products and drag or use arrow buttons to set display order."
        actions={
          <button type="button" onClick={() => setDialogCategory(null)} className={primaryButtonClass}>
            <Plus className="h-4 w-4" aria-hidden />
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
          title="No categories found"
          description="Create your first category to start organizing products."
          actionLabel="Add category"
          onAction={() => setDialogCategory(null)}
        />
      ) : (
        <SortableList
          items={categories}
          getId={(c) => c.id}
          disabled={hasSearch}
          label="Product categories"
          onReorder={async (ids) => {
            await reorderCategories(ids);
            router.refresh();
          }}
          renderItem={(category) => {
            const thumb = normalizeUploadUrl(category.image_url);
            return (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden border border-sb-border bg-sb-elevated">
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt={category.name} className="h-full w-full object-cover" />
                    ) : (
                      <Folder className="h-4 w-4 text-sb-muted" aria-hidden />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="m-0 truncate font-medium text-sb-text">{category.name}</p>
                    <p className="m-0 font-mono text-[11px] text-sb-muted uppercase">Position #{category.position}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDialogCategory(category)}
                    className={secondaryButtonClass}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden />
                    Edit
                  </button>
                  <DeleteButton
                    title={`Delete ${category.name}?`}
                    description={`Delete category "${category.name}"? Categories with existing products cannot be deleted.`}
                    onConfirm={() => deleteCategory(category.id)}
                  />
                </div>
              </div>
            );
          }}
        />
      )}

      {dialogCategory !== undefined ? (
        <CategoryFormDialog
          category={dialogCategory}
          onClose={() => setDialogCategory(undefined)}
        />
      ) : null}
    </div>
  );
}
