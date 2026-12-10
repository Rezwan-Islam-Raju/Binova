import { formatQuantity } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Quantity({
  value,
  unit,
  className,
}: {
  value: string | number | null | undefined;
  unit?: string | null;
  className?: string;
}) {
  return (
    <span className={cn("tabular-nums whitespace-nowrap", className)}>
      {formatQuantity(value, unit ?? "")}
    </span>
  );
}
