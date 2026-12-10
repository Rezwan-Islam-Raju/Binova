import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-sb-border pb-4", className)}>
      <div className="min-w-0">
        {eyebrow ? (
          <p className="m-0 mb-1 font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">{eyebrow}</p>
        ) : null}
        <h1 className="m-0 font-display text-[22px] leading-tight font-semibold tracking-[-0.03em] text-sb-text sm:text-[26px]">
          {title}
        </h1>
        {subtitle ? <p className="m-0 mt-1 text-[14px] text-sb-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2" data-print-hide="true">{actions}</div> : null}
    </div>
  );
}
