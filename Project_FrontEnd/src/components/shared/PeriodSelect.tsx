"use client";

import { SegmentedControl } from "@/components/ui";
import { useUrlState } from "@/hooks/useUrlState";

export function PeriodSelect({
  paramKey = "period",
  options,
  defaultValue,
  clearDateRange = false,
  label = "Period",
}: {
  paramKey?: string;
  options: { value: string; label: string }[];
  defaultValue: string;
  clearDateRange?: boolean;
  label?: string;
}) {
  const { get, set } = useUrlState();
  const current = get(paramKey) || defaultValue;

  return (
    <SegmentedControl
      label={label}
      options={options}
      value={current}
      onChange={(next) => {
        const updates: Record<string, string | null> = { [paramKey]: next };
        if (clearDateRange) {
          updates.from = null;
          updates.to = null;
        }
        set(updates, { resetPage: true });
      }}
    />
  );
}
