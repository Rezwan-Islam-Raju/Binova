
import { ReactNode } from "react";

export function SettingsSection({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-none border border-hj-border bg-hj-card p-4 sm:p-6">
      <h3 className="font-display text-lg font-semibold tracking-tight text-hj-text">
        {title}
      </h3>
      {subtitle && (
        <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.06em] text-hj-muted">
          {subtitle}
        </p>
      )}
      <div className="mt-4 sm:mt-5">{children}</div>
    </section>
  );
}
