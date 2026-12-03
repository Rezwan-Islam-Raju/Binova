function formatExperience(years?: number | null, months?: number | null) {
  if (years == null && months == null) return null;
  const y = years ?? 0;
  const m = months ?? 0;
  const yearLabel = y === 1 ? "Year" : "Years";
  const monthLabel = m === 1 ? "Month" : "Months";
  return `Experience: ${y} ${yearLabel} ${m} ${monthLabel}`;
}

export function MatchingScore({
  score,
  years,
  months,
  className = "min-w-[160px] max-w-[220px]",
}: {
  score?: number | null;
  years?: number | null;
  months?: number | null;
  className?: string;
}) {
  const experience = formatExperience(years, months);
  const value = score != null ? Math.max(0, Math.min(100, score)) : null;
  const barColor =
    value == null
      ? "bg-hj-border-strong"
      : value >= 80
        ? "bg-hj-success"
        : value >= 60
          ? "bg-hj-text-soft"
          : "bg-hj-danger";
  const textColor =
    value == null
      ? "text-hj-muted"
      : value >= 80
        ? "text-hj-success"
        : value >= 60
          ? "text-hj-text-soft"
          : "text-hj-danger";

  return (
    <div className={className}>
      {experience && (
        <p className="font-mono text-[11px] uppercase tracking-[0.04em] text-hj-muted">
          {experience}
        </p>
      )}
      <div className={`flex items-center gap-2 ${experience ? "mt-1.5" : ""}`}>
        <div className="h-1 min-w-0 flex-1 overflow-hidden bg-hj-border-strong">
          <div
            className={`h-full transition-[width] ${barColor}`}
            style={{ width: `${value ?? 0}%` }}
          />
        </div>
        <span
          className={`shrink-0 font-mono text-[11px] tabular-nums ${textColor}`}
        >
          {value != null ? `${value}%` : "—"}
        </span>
      </div>
    </div>
  );
}
