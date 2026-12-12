'use client';

import type { ReactNode } from 'react';
import { formatCount } from '@/lib/format';
import { cn } from '@/lib/utils';
import { SubmitButton } from './Button';
import { cardClass, cardHeadingClass, cardSubClass, eyebrowClass, primaryButtonClass, secondaryButtonClass } from './styles';

/* ---------- Card ---------- */
export function Card({ className, children }: { className?: string; children: ReactNode }) {
    return <section className={cn(cardClass, className)}>{children}</section>;
}

/** Card header: title + small description, link/button on the right; a divider below */
export function SectionHeader({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-sb-border px-5 py-3">
            <div className="py-1">
                <h2 className={cardHeadingClass}>{title}</h2>
                {sub ? <p className={cardSubClass}>{sub}</p> : null}
            </div>
            {children}
        </div>
    );
}

/** A section on the settings page */
export function SettingsSection({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
    return (
        <section className="rounded-none border border-sb-border bg-sb-card p-4 sm:p-6">
            <h3 className="m-0 font-display text-lg font-semibold tracking-tight text-sb-text">{title}</h3>
            {subtitle ? <p className="m-0 mt-1 font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">{subtitle}</p> : null}
            <div className="mt-4 sm:mt-5">{children}</div>
        </section>
    );
}

/* ---------- KPI card: small label, big number, hint below ---------- */
export function KpiCard({
    label,
    value,
    hint,
    trend,
    trendTone = 'neutral',
}: {
    label: string;
    value: string;
    hint?: string;
    trend?: string;
    trendTone?: 'up' | 'down' | 'neutral';
}) {
    return (
        <div className={cn(cardClass, 'block px-4 py-4 transition hover:border-sb-text/40 sm:px-5')}>
            <p className={cn(eyebrowClass, 'truncate')}>{label}</p>
            <p className="m-0 mt-2 font-display text-[30px] leading-none font-semibold tracking-[-0.03em] text-sb-text tabular-nums">{value}</p>
            {hint ? <p className="m-0 mt-2 text-[13px] text-sb-muted">{hint}</p> : null}
            {trend ? (
                <p className={cn('m-0 text-[13px]', trendTone === 'up' ? 'text-sb-success' : trendTone === 'down' ? 'text-sb-danger-soft' : 'text-sb-muted')}>
                    {trend}
                </p>
            ) : null}
        </div>
    );
}

/* ---------- Tabs: 2px orange underline, count beside ---------- */
export function Tabs<T extends string>({
    tabs,
    value,
    onChange,
    label,
}: {
    tabs: { value: T; label: string; count?: number }[];
    value: T;
    onChange: (value: T) => void;
    label: string;
}) {
    return (
        <div role="tablist" aria-label={label} className="-mx-4 flex gap-x-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
            {tabs.map((tab) => (
                <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={value === tab.value}
                    onClick={() => onChange(tab.value)}
                    className="h-11 shrink-0 border-b-2 border-transparent px-2 text-sb-nav transition hover:text-sb-text aria-selected:border-sb-brand aria-selected:text-sb-text xl:px-3"
                >
                    {tab.label}
                    {tab.count != null ? <span className="ml-1 text-sb-muted tabular-nums">{formatCount(tab.count)}</span> : null}
                </button>
            ))}
        </div>
    );
}

/* ---------- Segmented control: Today / This week / This month ---------- */
export function SegmentedControl<T extends string>({
    options,
    value,
    onChange,
    label,
}: {
    options: { value: T; label: string }[];
    value: T;
    onChange: (value: T) => void;
    label: string;
}) {
    return (
        <div role="group" aria-label={label} className="flex border border-sb-border">
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={value === option.value}
                    onClick={() => onChange(option.value)}
                    className="h-11 px-4 text-sb-nav transition hover:text-sb-text aria-pressed:bg-sb-brand aria-pressed:text-sb-paper-ink"
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}

/* ---------- Table ---------- */
export type Column<Row> = {
    key: string;
    header: string;
    /** Right-aligned (money, numbers) */
    align?: 'left' | 'right';
    className?: string;
    render: (row: Row) => ReactNode;
};

export function DataTable<Row>({
    columns,
    rows,
    rowKey,
    loading = false,
    caption,
}: {
    columns: Column<Row>[];
    rows: Row[];
    rowKey: (row: Row) => string | number;
    loading?: boolean;
    caption?: string;
}) {
    return (
        <div aria-busy={loading} className={cn('overflow-x-auto transition-opacity', loading && 'opacity-60')}>
            <table className="w-full min-w-[720px] border-collapse text-left">
                {caption ? <caption className="sr-only">{caption}</caption> : null}
                <thead>
                    <tr className="border-b border-sb-border">
                        {columns.map((col) => (
                            <th
                                key={col.key}
                                scope="col"
                                className={cn(
                                    'px-4 py-3 font-mono text-[11px] font-normal tracking-[0.06em] text-sb-muted uppercase first:pl-6 last:pr-6',
                                    col.align === 'right' && 'text-right',
                                    col.className,
                                )}
                            >
                                {col.header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-sb-border-soft">
                    {rows.map((row) => (
                        <tr key={rowKey(row)} className="transition hover:bg-sb-border-soft/60">
                            {columns.map((col) => (
                                <td
                                    key={col.key}
                                    className={cn(
                                        'px-4 py-3.5 align-middle text-[14px] text-sb-text first:pl-6 last:pr-6',
                                        col.align === 'right' && 'text-right tabular-nums',
                                        col.className,
                                    )}
                                >
                                    {col.render(row)}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/* ---------- Pagination ---------- */
export function Pagination({
    page,
    perPage,
    total,
    noun,
    onPage,
}: {
    page: number;
    perPage: number;
    total: number;
    noun: string;
    onPage: (page: number) => void;
}) {
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const from = total === 0 ? 0 : (page - 1) * perPage + 1;
    const to = Math.min(page * perPage, total);
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sb-border px-4 py-2 sm:px-6">
            <p className="m-0 py-3 text-[14px] text-sb-muted tabular-nums">
                {from}–{to} of {formatCount(total)} {noun}
            </p>
            {lastPage > 1 ? (
                <div className="flex items-center gap-2">
                    <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className={cn(secondaryButtonClass, 'border-transparent')}>
                        ← Prev
                    </button>
                    <span className="font-mono text-[12px] tracking-[0.06em] text-sb-muted uppercase">
                        Page {page} of {lastPage}
                    </span>
                    <button type="button" disabled={page >= lastPage} onClick={() => onPage(page + 1)} className={cn(secondaryButtonClass, 'border-transparent')}>
                        Next →
                    </button>
                </div>
            ) : null}
        </div>
    );
}

/* ---------- List row (short lists: recent invoices, due customers) ---------- */
export function ListRow({ title, meta, end }: { title: ReactNode; meta?: ReactNode; end?: ReactNode }) {
    return (
        <li className="flex items-center gap-3 px-5 py-3">
            <div className="min-w-0 flex-1">
                <p className="m-0 truncate py-0.5 text-[15px] font-medium text-sb-text">{title}</p>
                {meta ? <p className="m-0 truncate text-[13px] text-sb-muted">{meta}</p> : null}
            </div>
            {end ? <div className="shrink-0">{end}</div> : null}
        </li>
    );
}

/* ---------- Meter bar (stock level, progress) ---------- */
export function MeterBar({ value, max, tone = 'brand' }: { value: number; max: number; tone?: 'brand' | 'danger' | 'success' }) {
    const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
    return (
        <div className="h-2.5 bg-sb-border-soft" role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
            <div
                className={cn('h-full transition-all duration-500', tone === 'danger' ? 'bg-sb-danger' : tone === 'success' ? 'bg-sb-success' : 'bg-sb-brand')}
                style={{ width: `${pct}%` }}
            />
        </div>
    );
}

/* ---------- Small bar chart: last bar in bold orange ---------- */
export function MiniBarChart({ points }: { points: { label: string; value: number }[] }) {
    const max = Math.max(1, ...points.map((p) => p.value));
    return (
        <div>
            <div className={cn('flex h-36 items-end', points.length > 14 ? 'gap-px' : 'gap-1 sm:gap-1.5')}>
                {points.map((point, index) => (
                    <div key={point.label} title={`${point.label}: ${formatCount(point.value)}`} className="flex h-full flex-1 flex-col justify-end">
                        <span className="sr-only">
                            {point.label}: {formatCount(point.value)}
                        </span>
                        <div
                            className={cn('min-h-0.5 transition-all duration-500', index === points.length - 1 ? 'bg-sb-brand' : 'bg-sb-brand/40')}
                            style={{ height: `${(point.value / max) * 100}%` }}
                        />
                    </div>
                ))}
            </div>
            <p className="m-0 mt-2 flex justify-between font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">
                <span>{points[0]?.label}</span>
                <span>{points.at(-1)?.label}</span>
            </p>
        </div>
    );
}

/* ---------- Save bar: sticks to the bottom of the form ---------- */
export function SaveBar({
    dirty,
    saving,
    onDiscard,
    submitLabel,
    idleMessage,
}: {
    dirty: boolean;
    saving: boolean;
    onDiscard: () => void;
    submitLabel: string;
    idleMessage?: string;
}) {
    return (
        <div className="sticky bottom-0 z-10 -mx-4 border-t border-sb-border bg-sb-card/95 px-4 py-3 backdrop-blur short:py-2 sm:-mx-6 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="m-0 hidden text-[13px] text-sb-muted sm:block">{dirty ? 'You have unsaved changes' : idleMessage}</p>
                <div className="flex w-full gap-2.5 sm:w-auto">
                    {dirty ? (
                        <button type="button" onClick={onDiscard} className={cn(secondaryButtonClass, 'flex-1 sm:flex-none')}>
                            Discard
                        </button>
                    ) : null}
                    <SubmitButton processing={saving} processingLabel="Saving…" className={cn(primaryButtonClass, 'flex-1 sm:flex-none')}>
                        {submitLabel}
                    </SubmitButton>
                </div>
            </div>
        </div>
    );
}
