import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import {
    Card,
    DashboardSkeleton,
    inlineLinkClass,
    KpiCard,
    ListRow,
    MeterBar,
    MiniBarChart,
    primaryButtonClass,
    SectionHeader,
    SegmentedControl,
    StatusPill,
} from '@/components/ui';
import { DUE_CUSTOMERS, INVOICES, LOWEST_QUANTITY, PRODUCTS, SALES_TREND } from '@/data/mock';
import { formatCount, formatDate, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';

type Period = 'today' | 'week' | 'month';

const PERIODS: { value: Period; label: string }[] = [
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This week' },
    { value: 'month', label: 'This month' },
];

/** Sample figures per period */
const KPIS: Record<Period, { sales: number; profit: number; vat: number; due: number; expense: number; returns: number; wastage: number; completed: number; drafts: number }> = {
    today: { sales: 21300, profit: 5120, vat: 1065, due: 6400, expense: 1800, returns: 450, wastage: 0, completed: 14, drafts: 3 },
    week: { sales: 118600, profit: 27940, vat: 5930, due: 18360, expense: 12400, returns: 2100, wastage: 640, completed: 86, drafts: 3 },
    month: { sales: 452300, profit: 104800, vat: 22615, due: 33760, expense: 48900, returns: 7350, wastage: 2210, completed: 341, drafts: 3 },
};

const linkClass = cn(inlineLinkClass, 'inline-flex h-11 shrink-0 items-center');

export function DashboardPage() {
    const [period, setPeriod] = useState<Period>('week');
    const [loading, setLoading] = useState(true);

    // Show the skeleton on first load, then the data
    useEffect(() => {
        const t = window.setTimeout(() => setLoading(false), 900);
        return () => window.clearTimeout(t);
    }, []);

    const k = KPIS[period];
    const periodLabel = PERIODS.find((p) => p.value === period)!.label;
    const lowStock = PRODUCTS.filter((p) => p.stock <= LOWEST_QUANTITY).sort((a, b) => a.stock - b.stock);

    return (
        <AppShell
            title="Dashboard"
            actions={
                <Link to="/app/products" className={cn(primaryButtonClass, 'h-10')}>
                    New invoice
                </Link>
            }
        >
            <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="text-[14px] text-sb-muted">Numbers for</span>
                <SegmentedControl label="Time range" options={PERIODS} value={period} onChange={setPeriod} />
            </div>

            {loading ? (
                <DashboardSkeleton />
            ) : (
                <div className="space-y-6">
                    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                        <KpiCard label="Sales" value={formatMoney(k.sales)} hint={periodLabel} trend="↑ 12% vs last period" trendTone="up" />
                        <KpiCard label="Profit (FIFO)" value={formatMoney(k.profit)} hint="Sales − cost of goods" trend="↑ 8% vs last period" trendTone="up" />
                        <KpiCard label="VAT collected" value={formatMoney(k.vat)} hint={periodLabel} />
                        <KpiCard label="Customer due" value={formatMoney(k.due)} hint="Still to collect" trend="3 customers" />
                    </section>

                    <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                        {[
                            ['Expenses', formatMoney(k.expense)],
                            ['Returns', formatMoney(k.returns)],
                            ['Wastage loss', formatMoney(k.wastage)],
                            ['Completed invoices', formatCount(k.completed)],
                            ['Draft invoices', formatCount(k.drafts)],
                        ].map(([label, value]) => (
                            <div key={label} className="border border-sb-border-soft px-3 py-2">
                                <p className="m-0 font-mono text-[11px] tracking-[0.06em] text-sb-muted uppercase">{label}</p>
                                <p className="m-0 font-display text-[18px] font-semibold text-sb-text tabular-nums">{value}</p>
                            </div>
                        ))}
                    </section>

                    <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                        <Card>
                            <SectionHeader title="Sales per day" sub="Last 14 days" />
                            <div className="p-5">
                                <MiniBarChart points={SALES_TREND} />
                            </div>
                        </Card>

                        <Card>
                            <SectionHeader title="Low stock" sub={`At or below ${LOWEST_QUANTITY} units`}>
                                <Link to="/app/stock" className={linkClass}>
                                    View stock
                                </Link>
                            </SectionHeader>
                            <ul className="m-0 list-none divide-y divide-sb-border-soft p-0">
                                {lowStock.slice(0, 5).map((p) => (
                                    <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_6rem] items-center gap-x-4 px-5 py-3">
                                        <div className="min-w-0">
                                            <p className="m-0 truncate text-[15px] font-medium text-sb-text">{p.name}</p>
                                            <p className="m-0 text-[13px] text-sb-muted">
                                                {p.code} · {formatCount(p.stock)} {p.unit} left
                                            </p>
                                        </div>
                                        <div className="space-y-1.5">
                                            <StatusPill status={p.stock === 0 ? 'out_of_stock' : 'low_stock'} label={p.stock === 0 ? 'Out' : 'Low'} />
                                            <MeterBar value={p.stock} max={LOWEST_QUANTITY} tone={p.stock === 0 ? 'danger' : 'brand'} />
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </Card>
                    </div>

                    <div className="grid gap-6 xl:grid-cols-2">
                        <Card>
                            <SectionHeader title="Recent invoices" sub="Latest 10">
                                <Link to="/app/invoices" className={linkClass}>
                                    All invoices
                                </Link>
                            </SectionHeader>
                            <ul className="m-0 list-none divide-y divide-sb-border-soft p-0">
                                {INVOICES.map((inv) => (
                                    <ListRow
                                        key={inv.id}
                                        title={
                                            <>
                                                <span className="font-mono text-[13px] text-sb-muted">{inv.no}</span> {inv.customer}
                                            </>
                                        }
                                        meta={`${formatDate(inv.date)} · ${formatMoney(inv.grandTotal)}`}
                                        end={<StatusPill status={inv.status === 'draft' ? 'draft' : inv.paymentStatus} />}
                                    />
                                ))}
                            </ul>
                        </Card>

                        <Card>
                            <SectionHeader title="Customers with due" sub="Highest first">
                                <Link to="/app/customers" className={linkClass}>
                                    Due list
                                </Link>
                            </SectionHeader>
                            <ul className="m-0 list-none divide-y divide-sb-border-soft p-0">
                                {DUE_CUSTOMERS.map((c) => (
                                    <ListRow
                                        key={c.name}
                                        title={c.name}
                                        meta={c.phone}
                                        end={<span className="font-display text-[18px] font-semibold text-sb-text tabular-nums">{formatMoney(c.due)}</span>}
                                    />
                                ))}
                            </ul>
                        </Card>
                    </div>
                </div>
            )}
        </AppShell>
    );
}
