import { inlineLinkClass, secondaryButtonClass } from '@/components/ui';
import { formatDateTime, formatDeadline, formatMoney, paymentMethodLabel } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Head, Link, usePage } from '@inertiajs/react';
import type { Receipt } from '../types';

const CYCLES: Record<string, string> = { monthly: 'Monthly', yearly: 'Yearly' };

export default function ReceiptPage() {
    const { receipt } = usePage<{ receipt: Receipt }>().props;
    const billedTo = [receipt.company.name, receipt.company.address, receipt.company.country].filter(Boolean);
    const converted = receipt.charged_currency && receipt.charged_currency !== receipt.currency;
    const rows: [string, string][] = [
        ['Date paid', formatDateTime(receipt.paid_at)],
        ['Plan', [...new Set([receipt.plan.name, CYCLES[receipt.plan.billing_cycle ?? '']].filter(Boolean))].join(' · ')],
        ['Period', `${formatDeadline(receipt.period.starts_at)} to ${formatDeadline(receipt.period.ends_at)}`],
        ['Payment method', receipt.payment_method ? paymentMethodLabel(receipt.payment_method) : 'SSLCommerz'],
        ['Transaction ID', receipt.transaction_id ?? '—'],
        ['Reference', receipt.reference ?? '—'],
    ];

    return (
        <main className="bg-hj-bg text-hj-text min-h-svh px-4 py-10 font-sans sm:py-16 print:bg-white print:p-0 print:**:text-black">
            <Head title={`Receipt ${receipt.number}`} />
            <div className="mx-auto max-w-2xl">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
                    <Link href={route('billing.index')} className={inlineLinkClass}>
                        ← Back to billing
                    </Link>
                    <button type="button" onClick={() => window.print()} className={secondaryButtonClass}>
                        Print or save as PDF
                    </button>
                </div>

                <article className="border-hj-border bg-hj-card border p-6 sm:p-10 print:border-0 print:p-0">
                    <header className="border-hj-border flex flex-wrap items-start justify-between gap-6 border-b pb-6">
                        <div>
                            <p className="font-display m-0 text-2xl font-semibold tracking-[-0.03em]">HireJudge</p>
                            <p className="text-hj-muted m-0 mt-1 text-[14px]">hirejudge.com</p>
                        </div>
                        <div className="text-right">
                            <h1 className="font-display m-0 text-xl font-semibold tracking-[-0.03em]">Receipt</h1>
                            <p className="text-hj-muted m-0 mt-1 font-mono text-[13px]">{receipt.number}</p>
                        </div>
                    </header>

                    <section className="border-hj-border grid gap-6 border-b py-6 sm:grid-cols-2">
                        <div>
                            <p className="text-hj-muted m-0 font-mono text-[12px] tracking-[0.06em] uppercase">Billed to</p>
                            {billedTo.map((line) => (
                                <p key={line} className="m-0 mt-1 text-[15px]">
                                    {line}
                                </p>
                            ))}
                        </div>
                        <div className="sm:text-right">
                            <p className="text-hj-muted m-0 font-mono text-[12px] tracking-[0.06em] uppercase">Amount paid</p>
                            <p className="font-display m-0 mt-1 text-3xl font-semibold tracking-[-0.03em]">
                                {formatMoney(receipt.amount, receipt.currency)}
                            </p>
                            {converted ? (
                                <p className="text-hj-muted m-0 mt-1 text-[13px]">
                                    Charged as {formatMoney(receipt.charged_amount, receipt.charged_currency ?? undefined)}
                                </p>
                            ) : null}
                        </div>
                    </section>

                    <dl className="m-0 py-2">
                        {rows.map(([label, value]) => (
                            <div
                                key={label}
                                className="border-hj-border-soft grid grid-cols-[9rem_minmax(0,1fr)] gap-4 border-b py-3 text-[14px] last:border-b-0"
                            >
                                <dt className="text-hj-muted">{label}</dt>
                                <dd
                                    className={cn(
                                        'm-0 break-words',
                                        label === 'Transaction ID' || label === 'Reference' ? 'font-mono text-[13px]' : '',
                                    )}
                                >
                                    {value}
                                </dd>
                            </div>
                        ))}
                    </dl>

                    <p className="text-hj-muted border-hj-border m-0 border-t pt-6 text-[13px]">
                        Paid securely through SSLCommerz. Plans don&apos;t renew automatically. Keep this receipt for your records.
                    </p>
                </article>
            </div>
        </main>
    );
}
