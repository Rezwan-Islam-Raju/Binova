import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Money({
  value,
  currency = "BDT",
  className,
  dangerIfNegative = true,
}: {
  value: string | number | null | undefined;
  currency?: string;
  className?: string;
  dangerIfNegative?: boolean;
}) {
  const numeric = typeof value === "number" ? value : Number(value);
  const isNegative = Number.isFinite(numeric) && numeric < 0;

  return (
    <span className={cn("tabular-nums whitespace-nowrap", dangerIfNegative && isNegative && "text-sb-danger-soft", className)}>
      {formatMoney(value, currency)}
    </span>
  );
}
