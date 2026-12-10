"use client";

import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { fieldClass } from "@/components/ui";
import { useDebounce } from "@/hooks/useDebounce";
import { useUrlState } from "@/hooks/useUrlState";
import { cn } from "@/lib/utils";

export function SearchInput({
  paramKey = "search",
  placeholder = "Search…",
  label = "Search",
  className,
}: {
  paramKey?: string;
  placeholder?: string;
  label?: string;
  className?: string;
}) {
  const { get, set } = useUrlState();
  const urlValue = get(paramKey);
  const [value, setValue] = useState(urlValue);
  const debounced = useDebounce(value, 300);
  const lastCommittedRef = useRef(urlValue);

  useEffect(() => {
    setValue(urlValue);
    lastCommittedRef.current = urlValue;
  }, [urlValue]);

  useEffect(() => {
    const trimmed = debounced.trim();
    if (trimmed === lastCommittedRef.current.trim()) return;
    lastCommittedRef.current = trimmed;
    set({ [paramKey]: trimmed || null }, { resetPage: true, replace: true });
  }, [debounced, paramKey, set]);

  return (
    <div className={cn("relative min-w-[200px] flex-1 sm:max-w-xs", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-sb-muted" aria-hidden />
      <label className="sr-only" htmlFor={`search-${paramKey}`}>
        {label}
      </label>
      <input
        id={`search-${paramKey}`}
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        className={cn(fieldClass, "pl-9", value && "pr-9")}
      />
      {value ? (
        <button
          type="button"
          onClick={() => {
            setValue("");
            lastCommittedRef.current = "";
            set({ [paramKey]: null }, { resetPage: true, replace: true });
          }}
          aria-label="Clear search"
          className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center text-sb-muted transition hover:text-sb-text"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}
