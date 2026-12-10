"use client";

import { Pencil, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { DeleteButton, SearchInput } from "@/components/shared";
import {
  Card,
  EmptyState,
  fieldClass,
  FormError,
  primaryButtonClass,
  secondaryButtonClass,
  SubmitButton,
  Tabs,
} from "@/components/ui";
import { useMutation } from "@/hooks/useMutation";
import { useUrlState } from "@/hooks/useUrlState";
import { createAttribute, deleteAttribute, updateAttribute } from "../api";
import { ATTRIBUTE_TABS, type AttributeItem, type AttributeType } from "../types";

export function AttributesView({
  activeType,
  items,
}: {
  activeType: AttributeType;
  items: AttributeItem[];
}) {
  const { set } = useUrlState();
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");

  const tabMeta = ATTRIBUTE_TABS.find((t) => t.value === activeType) ?? ATTRIBUTE_TABS[0];

  const createMut = useMutation((name: string) => createAttribute(activeType, name), {
    success: `${tabMeta.singular} added.`,
    onSuccess: () => setNewName(""),
  });

  const updateMut = useMutation(
    ({ id, name }: { id: number; name: string }) => updateAttribute(activeType, id, name),
    {
      success: `${tabMeta.singular} updated.`,
      onSuccess: () => setEditingId(null),
    },
  );

  function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!newName.trim()) return;
    void createMut.run(newName.trim());
  }

  function handleSaveEdit(event: FormEvent, id: number) {
    event.preventDefault();
    if (!editName.trim()) return;
    void updateMut.run({ id, name: editName.trim() });
  }

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Product catalog"
        title="Attributes"
        subtitle="Manage reusable units, colors, sizes, and weights for your products."
      />

      <div className="border-b border-sb-border">
        <Tabs
          label="Attribute types"
          value={activeType}
          onChange={(next) => {
            setEditingId(null);
            createMut.clearErrors();
            set({ type: next, search: null }, { resetPage: false });
          }}
          tabs={ATTRIBUTE_TABS.map((t) => ({ value: t.value, label: t.label }))}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput placeholder={`Search ${tabMeta.label.toLowerCase()}…`} />

        <form noValidate onSubmit={handleCreate} className="flex flex-wrap items-center gap-2">
          <label htmlFor="new-attribute-name" className="sr-only">
            New {tabMeta.singular} name
          </label>
          <input
            id="new-attribute-name"
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={`New ${tabMeta.singular} name…`}
            className={`${fieldClass} w-48 sm:w-56`}
          />
          <SubmitButton
            processing={createMut.pending}
            processingLabel="Adding…"
            className={primaryButtonClass}
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add {tabMeta.singular}
          </SubmitButton>
        </form>
      </div>

      <FormError message={createMut.fieldErrors.name ?? createMut.error ?? updateMut.fieldErrors.name ?? updateMut.error} />

      {items.length === 0 ? (
        <EmptyState
          title={`No ${tabMeta.label.toLowerCase()} yet`}
          description={`Add your first ${tabMeta.singular} above to use it on products.`}
        />
      ) : (
        <Card>
          <ul className="m-0 list-none divide-y divide-sb-border-soft p-0">
            {items.map((item) => {
              const isEditing = editingId === item.id;
              return (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  {isEditing ? (
                    <form
                      noValidate
                      onSubmit={(e) => handleSaveEdit(e, item.id)}
                      className="flex flex-1 flex-wrap items-center gap-2"
                    >
                      <label htmlFor={`edit-attr-${item.id}`} className="sr-only">
                        Edit {item.name}
                      </label>
                      <input
                        id={`edit-attr-${item.id}`}
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className={`${fieldClass} max-w-xs`}
                        autoFocus
                      />
                      <SubmitButton processing={updateMut.pending} processingLabel="Saving…" className={primaryButtonClass}>
                        Save
                      </SubmitButton>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className={secondaryButtonClass}
                      >
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <>
                      <span className="font-medium text-sb-text">{item.name}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            updateMut.clearErrors();
                            setEditingId(item.id);
                            setEditName(item.name);
                          }}
                          className={secondaryButtonClass}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden />
                          Rename
                        </button>
                        <DeleteButton
                          title={`Delete ${item.name}?`}
                          description={`Remove "${item.name}" from ${tabMeta.label.toLowerCase()}? If any product uses it, deletion will be blocked.`}
                          onConfirm={() => deleteAttribute(activeType, item.id)}
                        />
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
