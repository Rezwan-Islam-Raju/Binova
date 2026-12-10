"use client";

import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { iconButtonClass, toastError, toastSuccess } from "@/components/ui";
import { ApiError } from "@/lib/errors";
import { cn } from "@/lib/utils";

export function SortableList<T>({
  items,
  getId,
  renderItem,
  onReorder,
  disabled = false,
  label = "Reorderable list",
}: {
  items: T[];
  getId: (item: T) => number;
  renderItem: (item: T, index: number) => ReactNode;
  onReorder: (orderedIds: number[]) => Promise<void>;
  disabled?: boolean;
  label?: string;
}) {
  const [ordered, setOrdered] = useState<T[]>(items);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setOrdered(items);
  }, [items]);

  async function commitMove(from: number, to: number) {
    if (disabled || saving || from === to || to < 0 || to >= ordered.length) return;
    const previous = ordered;
    const next = [...ordered];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setOrdered(next);
    setSaving(true);
    try {
      await onReorder(next.map(getId));
      toastSuccess("Order updated.");
    } catch (err) {
      setOrdered(previous);
      toastError(err instanceof ApiError ? err.message : "Could not save order.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ul aria-label={label} className="m-0 list-none divide-y divide-sb-border-soft border border-sb-border bg-sb-card p-0">
      {ordered.map((item, index) => {
        const id = getId(item);
        return (
          <li
            key={id}
            draggable={!disabled && !saving}
            onDragStart={() => setDragIndex(index)}
            onDragOver={(e) => {
              e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragIndex !== null && dragIndex !== index) {
                void commitMove(dragIndex, index);
              }
              setDragIndex(null);
            }}
            onDragEnd={() => setDragIndex(null)}
            className={cn(
              "flex items-center gap-3 px-4 py-3 transition",
              dragIndex === index && "bg-sb-elevated opacity-60",
            )}
          >
            <span
              className="cursor-grab text-sb-muted active:cursor-grabbing"
              aria-hidden="true"
              title="Drag to reorder"
            >
              <GripVertical className="h-4 w-4" />
            </span>

            <div className="min-w-0 flex-1">{renderItem(item, index)}</div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                disabled={disabled || saving || index === 0}
                onClick={() => void commitMove(index, index - 1)}
                aria-label={`Move item ${index + 1} up`}
                className={iconButtonClass}
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={disabled || saving || index === ordered.length - 1}
                onClick={() => void commitMove(index, index + 1)}
                aria-label={`Move item ${index + 1} down`}
                className={iconButtonClass}
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
