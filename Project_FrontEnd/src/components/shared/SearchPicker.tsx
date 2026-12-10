"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { fieldClass } from "@/components/ui";
import { useDebounce } from "@/hooks/useDebounce";
import { useDismiss } from "@/hooks/useDismiss";
import { cn } from "@/lib/utils";

export function SearchPicker<T>({
  label,
  placeholder = "Type to search…",
  fetchOptions,
  getKey,
  renderOption,
  onSelect,
  emptyText = "No matching items found.",
  disabled = false,
  inputId,
  clearOnSelect = true,
  className,
}: {
  label: string;
  placeholder?: string;
  fetchOptions: (query: string) => Promise<T[]>;
  getKey: (item: T) => string | number;
  renderOption: (item: T, active: boolean) => ReactNode;
  onSelect: (item: T) => void;
  emptyText?: string;
  disabled?: boolean;
  inputId?: string;
  clearOnSelect?: boolean;
  className?: string;
}) {
  const generatedId = useId();
  const id = inputId ?? generatedId;
  const listboxId = `${id}-listbox`;
  const containerRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const debounced = useDebounce(query, 200);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<T[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useDismiss(containerRef, open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchOptions(debounced.trim())
      .then((items) => {
        if (cancelled) return;
        setOptions(items);
        setActiveIndex(0);
      })
      .catch(() => {
        if (!cancelled) setError("Could not search right now.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debounced, fetchOptions, open]);

  function handleSelect(item: T) {
    onSelect(item);
    if (clearOnSelect) setQuery("");
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!open && (event.key === "ArrowDown" || event.key === "Enter")) {
      setOpen(true);
      return;
    }
    if (!open) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (options.length > 0 ? (prev + 1) % options.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (options.length > 0 ? (prev - 1 + options.length) % options.length : 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = options[activeIndex];
      if (target) handleSelect(target);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-autocomplete="list"
        disabled={disabled}
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={fieldClass}
      />

      {open ? (
        <div
          id={listboxId}
          role="listbox"
          className="absolute top-full right-0 left-0 z-40 mt-1 max-h-72 overflow-y-auto border border-sb-border bg-sb-card shadow-lg"
        >
          {loading ? (
            <p className="m-0 px-3.5 py-3 text-sm text-sb-muted">Searching…</p>
          ) : error ? (
            <p className="m-0 px-3.5 py-3 text-sm text-sb-danger-soft">{error}</p>
          ) : options.length === 0 ? (
            <p className="m-0 px-3.5 py-3 text-sm text-sb-muted">{emptyText}</p>
          ) : (
            options.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={getKey(item)}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelect(item)}
                  className={cn(
                    "block w-full border-b border-sb-border-soft px-3.5 py-2.5 text-left font-sans text-sm normal-case tracking-normal transition last:border-b-0",
                    active ? "bg-sb-elevated text-sb-text" : "text-sb-text-soft hover:bg-sb-elevated",
                  )}
                >
                  {renderOption(item, active)}
                </button>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
}
