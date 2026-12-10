"use client";

import { fieldClass, secondaryButtonClass } from "@/components/ui";
import { useUrlState } from "@/hooks/useUrlState";
import { cn } from "@/lib/utils";

export function DateRangeFilter({
  fromKey = "from",
  toKey = "to",
  clearPeriodOnDate = false,
  className,
}: {
  fromKey?: string;
  toKey?: string;
  clearPeriodOnDate?: boolean;
  className?: string;
}) {
  const { get, set } = useUrlState();
  const from = get(fromKey);
  const to = get(toKey);

  function update(key: string, value: string) {
    const updates: Record<string, string | null> = { [key]: value || null };
    if (clearPeriodOnDate && value) {
      updates.period = null;
    }
    set(updates, { resetPage: true });
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <div className="flex items-center gap-1.5">
        <label htmlFor={`date-${fromKey}`} className="font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
          From
        </label>
        <input
          id={`date-${fromKey}`}
          type="date"
          aria-label="From date"
          value={from}
          onChange={(e) => update(fromKey, e.target.value)}
          className={cn(fieldClass, "w-auto min-w-[144px]")}
        />
      </div>
      <div className="flex items-center gap-1.5">
        <label htmlFor={`date-${toKey}`} className="font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
          To
        </label>
        <input
          id={`date-${toKey}`}
          type="date"
          aria-label="To date"
          value={to}
          onChange={(e) => update(toKey, e.target.value)}
          className={cn(fieldClass, "w-auto min-w-[144px]")}
        />
      </div>
      {from || to ? (
        <button
          type="button"
          onClick={() => set({ [fromKey]: null, [toKey]: null }, { resetPage: true })}
          className={cn(secondaryButtonClass, "px-3")}
        >
          Clear dates
        </button>
      ) : null}
    </div>
  );
}
