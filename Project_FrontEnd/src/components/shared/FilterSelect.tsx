"use client";

import { fieldClass } from "@/components/ui";
import { useUrlState } from "@/hooks/useUrlState";
import { cn } from "@/lib/utils";

export type FilterOption = { value: string; label: string };

export function FilterSelect({
  paramKey,
  label,
  allLabel,
  options,
  className,
}: {
  paramKey: string;
  label: string;
  allLabel?: string;
  options: FilterOption[];
  className?: string;
}) {
  const { get, set } = useUrlState();
  const value = get(paramKey);

  return (
    <div className={cn("min-w-[140px]", className)}>
      <label htmlFor={`filter-${paramKey}`} className="sr-only">
        {label}
      </label>
      <select
        id={`filter-${paramKey}`}
        aria-label={label}
        value={value}
        onChange={(e) => set({ [paramKey]: e.target.value || null }, { resetPage: true })}
        className={fieldClass}
      >
        <option value="">{allLabel ?? `All ${label.toLowerCase()}`}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
