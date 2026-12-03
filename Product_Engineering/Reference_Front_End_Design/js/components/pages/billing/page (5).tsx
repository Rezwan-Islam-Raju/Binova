import { AppShell, StatusPill } from '@/components/app-shell';
import { CheckoutDialog } from '@/components/checkout-dialog';
import { SettingsSection } from '@/components/settings-nav';
import { BillingSkeleton } from '@/components/skeleton';
import { fieldHintClass, inlineLinkClass, secondaryButtonClass, SubmitButton, submitButtonClass } from '@/components/ui';
import { useRole } from '@/config/useRole';
import { ApiError } from '@/lib/api-client';
import { formatDateTime, formatDeadline, formatMoney, paymentMethodLabel, plural } from '@/lib/format';
import { toastError, toastSuccess } from '@/lib/toast';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';
import { Link, router, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useState } from 'react';
import { getBillingOverview, subscribeToTrial } from './api';
import type { BillingOverview, Plan, Subscription } from './types';

const DAY_MS = 86_400_000;
const CYCLE_UNITS: Record<string, string> = { monthly: 'month', yearly: 'year' };
const METHOD_LABELS: Record<string, string> = { lemonsqueezy: 'Lemon Squeezy', sslcommerz: 'SSLCommerz' };
const PAYMENT_ROW =
    'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 md:grid-cols-[minmax(0,1.5fr)_repeat(4,minmax(0,1fr))]';

const methodLabel = (value?: string | null) =>
    value ? (METHOD_LABELS[value] ?? paymentMethodLabel(value.charAt(0).toUpperCase() + value.slice(1))) : '—';

function planPeriod(subscription: Subscription, now: number, renewed: boolean) {
    const start = new Date(subscription.starts_at ?? now).getTime();
    const end = new Date(subscription.ends_at ?? now).getTime();
    const daysLeft = Math.max(0, Math.round((end - now) / DAY_MS));
    const used = end > start ? Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100)) : 100;
    return { daysLeft, used, ending: daysLeft <= 7 && !renewed };
}

export default function BillingPage() {
    const { auth } = usePage<SharedData>().props;
    const { isOwner } = useRole();
    const hasCompany = Boolean(auth.user?.company_id);

    const [overview, setOverview] = useState<BillingOverview | null>(null);
    const [loading, setLoading] = useState(hasCompany);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [busyPlanId, setBusyPlanId] = useState<number | null>(null);
    const [now, setNow] = useState(() => Date.now());
    const [returned] = useState(() => {
        const params = new URLSearchParams(window.location.search);
        return { status: params.get('checkout'), planId: Number(params.get('plan')) || null };
    });
    const [checkoutPlan, setCheckoutPlan] = useState<Plan | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setLoadError(null);
        try {
            setOverview(await getBillingOverview());
            setNow(Date.now());
        } catch (err) {
            setLoadError(err instanceof ApiError ? err.message : 'Could not load billing details.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (hasCompany) void load();
    }, [hasCompany, load]);

    useEffect(() => {
        if (returned.status) router.replace({ url: route('billing.index', undefined, false), preserveState: true, preserveScroll: true });
    }, [returned.status]);

    const waitingForPayment =
        returned.status === 'success' &&
        Boolean(overview) &&
        !overview?.upcoming &&
        (!overview?.subscription || Boolean(overview?.subscription?.plan?.is_trial));

    useEffect(() => {
        if (!waitingForPayment) return;
        let tries = 0;
        const timer = window.setInterval(() => {
            tries += 1;
            if (tries > 24) window.clearInterval(timer);
            else getBillingOverview().then(setOverview, () => undefined);
        }, 5000);
        return () => window.clearInterval(timer);
    }, [waitingForPayment]);

    const current = overview?.subscription ?? null;
    const upcoming = overview?.upcoming ?? null;
    const trialAvailable = overview?.trial_available ?? false;
    const plans = (overview?.plans ?? []).filter((plan) => !plan.is_trial || trialAvailable || current?.plan?.id === plan.id);
    const shared = plans.length > 1 ? plans[0].features.filter((feature) => plans.every((plan) => plan.features.includes(feature))) : [];
    const period = current ? planPeriod(current, now, Boolean(upcoming)) : null;
    const onTrial = Boolean(current?.plan?.is_trial);
    const payments = overview?.payments ?? [];
    const subscriptions = overview?.subscriptions ?? [];
    const nextStart = current && !onTrial ? (upcoming?.ends_at ?? current.ends_at) : null;
    const retryPlan = plans.find((plan) => plan.id === returned.planId && !plan.is_trial) ?? null;

    async function onSelectPlan(plan: Plan) {
        setBusyPlanId(plan.id);
        try {
            if (plan.is_trial) {
                await subscribeToTrial(plan.id);
                toastSuccess(`Your ${plan.trial_days ?? 14}-day free trial has started.`);
                router.reload({ only: ['billing'] });
                await load();
                return;
            }
            setCheckoutPlan(plan);
        } catch (err) {
            if (!(err instanceof ApiError)) toastError('Could not start this plan.');
        } finally {
            setBusyPlanId(null);
        }
    }

    function planAction(plan: Plan) {
        const isCurrent = current?.plan?.id === plan.id;
        if (isCurrent && !plan.is_trial && period?.ending) return 'Renew';
        if (isCurrent) return null;
        if (plan.is_trial) return 'Start free trial';
        if (onTrial) return 'Upgrade';
        return current ? `Switch to ${plan.name}` : `Choose ${plan.name}`;
    }

    if (!hasCompany) {
        return (
            <AppShell title="Billing" subtitle="Plans, subscriptions, and payment history">
                <div className="border-hj-brand-border bg-hj-brand-bg text-hj-text border px-4 py-4 text-[14px]">
                    <p className="m-0 font-medium">Set up your company first</p>
                    <p className="text-hj-muted m-0 mt-1">Your plan is shared across your company.</p>
                    <Link href={route('settings.company')} className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}>
                        Go to company settings →
                    </Link>
                </div>
            </AppShell>
        );
    }

    return (
        <AppShell title="Billing" subtitle="Plans, subscriptions, and payment history">
            {loading && !overview ? (
                <BillingSkeleton />
            ) : loadError ? (
                <div role="alert" className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft border px-4 py-4 text-[14px]">
                    <p className="m-0 font-medium">We couldn&apos;t load your billing details.</p>
                    <p className="m-0 mt-1">{loadError}</p>
                    <button type="button" onClick={() => void load()} className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}>
                        Try again
                    </button>
                </div>
            ) : (
                <div className="space-y-4">
                    {waitingForPayment ? (
                        <div role="status" className="border-hj-brand-border bg-hj-brand-bg text-hj-text border px-4 py-3 text-[14px]">
                            <p className="m-0 font-medium">Thanks! We&apos;re confirming your payment.</p>
                            <p className="text-hj-muted m-0 mt-1">
                                Your plan activates as soon as SSLCommerz confirms it, usually within a minute. This page checks by itself.
                            </p>
                            <button type="button" onClick={() => void load()} className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}>
                                Check again
                            </button>
                        </div>
                    ) : returned.status === 'success' && (upcoming || (current && !onTrial)) ? (
                        <div role="status" className="border-hj-success-border bg-hj-success-bg text-hj-text border px-4 py-3 text-[14px]">
                            <p className="m-0 font-medium">Payment received. Thank you!</p>
                            <p className="text-hj-muted m-0 mt-1">
                                {upcoming
                                    ? `Your ${upcoming.plan?.name ?? 'new'} plan starts on ${formatDeadline(upcoming.starts_at)}, when the current one ends.`
                                    : `Your ${current?.plan?.name ?? ''} plan is active until ${formatDeadline(current?.ends_at)}.`}{' '}
                                We emailed you a receipt.
                            </p>
                        </div>
                    ) : returned.status === 'review' ? (
                        <div role="status" className="border-hj-brand-border bg-hj-brand-bg text-hj-text border px-4 py-3 text-[14px]">
                            <p className="m-0 font-medium">Your payment is under review.</p>
                            <p className="text-hj-muted m-0 mt-1">
                                The payment provider flagged it for a routine security check. Your plan starts as soon as it&apos;s approved.
                            </p>
                        </div>
                    ) : returned.status === 'failed' || returned.status === 'cancelled' ? (
                        <div
                            role="alert"
                            className={cn(
                                'border px-4 py-3 text-[14px]',
                                returned.status === 'failed'
                                    ? 'border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft'
                                    : 'border-hj-border bg-hj-elevated text-hj-text',
                            )}
                        >
                            <p className="m-0 font-medium">
                                {returned.status === 'failed' ? "The payment didn't go through." : 'Payment cancelled.'}
                            </p>
                            <p className="m-0 mt-1">
                                {returned.status === 'failed'
                                    ? "You weren't charged. Try again, or use another card or payment method."
                                    : "You weren't charged. You can pay whenever you're ready."}
                            </p>
                            {isOwner ? (
                                retryPlan ? (
                                    <button
                                        type="button"
                                        onClick={() => setCheckoutPlan(retryPlan)}
                                        className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}
                                    >
                                        Try again
                                    </button>
                                ) : (
                                    <a href="#plans" className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}>
                                        See plans ↓
                                    </a>
                                )
                            ) : null}
                        </div>
                    ) : null}

                    <SettingsSection title="Current plan" subtitle="Shared across your company">
                        {current && period ? (
                            <div>
                                <p className="font-display text-hj-text m-0 text-xl font-semibold tracking-tight">
                                    {onTrial ? 'Free trial' : (current.plan?.name ?? 'Plan')}
                                </p>
                                <p className="text-hj-muted m-0 mt-1 text-[14px]">
                                    {onTrial
                                        ? 'Full access to every feature'
                                        : `${formatMoney(current.plan?.price, current.plan?.currency ?? 'USD')} / ${CYCLE_UNITS[current.plan?.billing_cycle ?? ''] ?? current.plan?.billing_cycle}`}
                                </p>
                                <p className={cn('m-0 mt-4 text-[15px] font-medium', period.ending ? 'text-hj-danger-soft' : 'text-hj-text')}>
                                    {period.daysLeft === 0
                                        ? `${onTrial ? 'Your trial' : 'Your plan'} ends today`
                                        : onTrial
                                          ? `Your trial ends in ${plural(period.daysLeft, 'day')} · ${formatDeadline(current.ends_at)}`
                                          : `Active until ${formatDeadline(current.ends_at)} · ${plural(period.daysLeft, 'day')} left`}
                                </p>
                                <div className="bg-hj-elevated mt-2 h-1.5 max-w-md" aria-hidden>
                                    <div
                                        className={cn('h-full', period.ending ? 'bg-hj-danger' : 'bg-hj-brand')}
                                        style={{ width: `${period.used}%` }}
                                    />
                                </div>
                                {current.plan?.max_jobs ? (
                                    <p className="text-hj-text m-0 mt-3 text-[14px]">
                                        {overview?.open_jobs ?? 0} of {plural(current.plan.max_jobs, 'open job')} in use
                                    </p>
                                ) : null}
                                {upcoming ? (
                                    <p className="text-hj-text m-0 mt-3 text-[14px]">
                                        Next: {upcoming.plan?.name ?? 'Plan'} from {formatDeadline(upcoming.starts_at)} to{' '}
                                        {formatDeadline(upcoming.ends_at)}
                                    </p>
                                ) : null}
                                <p className={fieldHintClass}>
                                    {onTrial
                                        ? 'Choose a paid plan before it ends to keep using HireJudge. Your jobs and candidates stay saved.'
                                        : upcoming
                                          ? 'Your next plan is already paid for. It starts by itself.'
                                          : "Plans don't renew automatically. We'll email you before this date."}
                                </p>
                                {(onTrial || period.ending) && !upcoming ? (
                                    <a href="#plans" className={cn(inlineLinkClass, 'mt-2 inline-block py-3')}>
                                        {onTrial ? 'See paid plans ↓' : 'Renew below ↓'}
                                    </a>
                                ) : null}
                            </div>
                        ) : (
                            <p className="text-hj-muted m-0 text-[14px]">You don&apos;t have an active plan. Choose one below to start hiring.</p>
                        )}
                    </SettingsSection>

                    <div id="plans" className="scroll-mt-20">
                        <SettingsSection
                            title={current ? 'Change plan' : 'Choose a plan'}
                            subtitle={
                                isOwner
                                    ? 'Secure checkout with SSLCommerz. Pay by Visa, Mastercard, or American Express.'
                                    : 'Only the company owner can buy or change a plan'
                            }
                        >
                            {plans.length === 0 ? (
                                <p className="text-hj-muted m-0 text-[14px]">No plans are available right now.</p>
                            ) : (
                                <div className="grid max-w-5xl grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-4">
                                    {plans.map((plan) => {
                                        const action = isOwner ? planAction(plan) : null;
                                        const isCurrent = current?.plan?.id === plan.id;
                                        const extras = plan.features.filter((feature) => !shared.includes(feature));
                                        const compare = Number(plan.compare_at_price);
                                        return (
                                            <div
                                                key={plan.id}
                                                className={cn(
                                                    'flex flex-col border p-5',
                                                    isCurrent ? 'border-hj-brand bg-hj-brand-bg' : 'border-hj-border bg-hj-elevated',
                                                )}
                                            >
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <p className="font-display text-hj-text m-0 text-lg font-semibold tracking-tight">{plan.name}</p>
                                                    {isCurrent ? (
                                                        <span className="border-hj-brand text-hj-text border px-2 py-0.5 font-mono text-[11px] tracking-[0.06em] uppercase">
                                                            Current
                                                        </span>
                                                    ) : plan.badge ? (
                                                        <span className="bg-hj-brand text-hj-paper-ink px-2 py-0.5 font-mono text-[11px] tracking-[0.06em] uppercase">
                                                            {plan.badge}
                                                        </span>
                                                    ) : null}
                                                </div>
                                                <p className="font-display text-hj-text m-0 mt-3 text-[26px] font-semibold tracking-tight">
                                                    {plan.is_trial ? 'Free' : formatMoney(plan.price, plan.currency ?? 'USD')}
                                                    <span className="text-hj-muted ml-1 font-sans text-[14px] font-normal tracking-normal">
                                                        {plan.is_trial
                                                            ? `for ${plural(plan.trial_days ?? 14, 'day')}`
                                                            : `/ ${CYCLE_UNITS[plan.billing_cycle ?? ''] ?? plan.billing_cycle}`}
                                                    </span>
                                                </p>
                                                {compare > Number(plan.price) || plan.billing_cycle === 'yearly' ? (
                                                    <p className="text-hj-muted m-0 mt-1 text-[13px]">
                                                        {compare > Number(plan.price) ? (
                                                            <s className="mr-2">{formatMoney(compare, plan.currency ?? 'USD')}</s>
                                                        ) : null}
                                                        {plan.billing_cycle === 'yearly'
                                                            ? `About ${formatMoney(Math.round(Number(plan.price) / 12), plan.currency ?? 'USD')} / month`
                                                            : null}
                                                    </p>
                                                ) : null}
                                                {plan.description ? <p className="text-hj-muted m-0 mt-2 text-[13px]">{plan.description}</p> : null}
                                                {extras.length ? (
                                                    <ul className="text-hj-muted m-0 mt-3 list-none space-y-1 p-0 text-[13px]">
                                                        {extras.map((feature) => (
                                                            <li key={feature}>✓ {feature}</li>
                                                        ))}
                                                    </ul>
                                                ) : null}
                                                <div className="mt-auto pt-5">
                                                    {action ? (
                                                        <SubmitButton
                                                            type="button"
                                                            processing={busyPlanId === plan.id}
                                                            processingLabel="Starting…"
                                                            disabled={busyPlanId !== null}
                                                            onClick={() => void onSelectPlan(plan)}
                                                            className={cn(submitButtonClass, 'sm:h-11')}
                                                        >
                                                            {action}
                                                        </SubmitButton>
                                                    ) : (
                                                        <button type="button" disabled className={cn(secondaryButtonClass, 'w-full')}>
                                                            {isCurrent ? 'Current plan' : 'Owner only'}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                            {shared.length ? (
                                <div className="border-hj-border mt-5 border-t pt-4">
                                    <p className="text-hj-text m-0 text-[14px] font-medium">Every plan includes</p>
                                    <ul className="text-hj-muted m-0 mt-2 grid list-none gap-x-6 gap-y-1.5 p-0 text-[13px] sm:grid-cols-2 lg:grid-cols-3">
                                        {shared.map((feature) => (
                                            <li key={feature}>✓ {feature}</li>
                                        ))}
                                    </ul>
                                </div>
                            ) : null}
                            {current ? (
                                <p className={fieldHintClass}>
                                    {onTrial
                                        ? 'Paying now ends the trial and starts your paid plan today.'
                                        : "Paying before your plan ends adds the new period after it, so you don't lose any days."}
                                </p>
                            ) : null}
                        </SettingsSection>
                    </div>

                    <SettingsSection title="Payment history">
                        {payments.length === 0 ? (
                            <p className="text-hj-muted m-0 text-[14px]">No payments yet.</p>
                        ) : (
                            <ul className="border-hj-border divide-hj-border-soft m-0 list-none divide-y border p-0 text-[13px]">
                                <li
                                    aria-hidden
                                    className={cn(
                                        PAYMENT_ROW,
                                        'bg-hj-elevated text-hj-muted hidden font-mono text-[11px] tracking-[0.06em] uppercase md:grid',
                                    )}
                                >
                                    <span>Payment</span>
                                    <span>Amount</span>
                                    <span>Method</span>
                                    <span>Status</span>
                                    <span>Reference</span>
                                </li>
                                {payments.map((payment) => (
                                    <li key={payment.id} className={PAYMENT_ROW}>
                                        <div className="min-w-0">
                                            <p className="text-hj-text m-0">{payment.plan?.name ?? 'Payment'}</p>
                                            <p className="text-hj-muted m-0">{formatDateTime(payment.paid_at || payment.created_at)}</p>
                                            {payment.status === 'completed' && payment.provider === 'sslcommerz' ? (
                                                <Link
                                                    href={route('billing.receipt', payment.id)}
                                                    className={cn(inlineLinkClass, 'inline-block py-1.5')}
                                                >
                                                    Receipt
                                                </Link>
                                            ) : null}
                                        </div>
                                        <div className="justify-self-end md:justify-self-auto">
                                            <p className="text-hj-text m-0 font-mono">{formatMoney(payment.amount, payment.currency ?? 'USD')}</p>
                                            {payment.charged_currency && payment.charged_currency !== payment.currency ? (
                                                <p className="text-hj-muted m-0 text-[12px]">
                                                    {formatMoney(payment.charged_amount, payment.charged_currency)} charged
                                                </p>
                                            ) : null}
                                        </div>
                                        <p className="text-hj-muted m-0">{methodLabel(payment.payment_method || payment.provider)}</p>
                                        <div className="justify-self-end md:justify-self-auto">
                                            <StatusPill status={payment.status} />
                                        </div>
                                        <p
                                            className={cn(
                                                'text-hj-muted m-0 truncate font-mono text-[12px]',
                                                !payment.transaction_id && 'max-md:hidden',
                                            )}
                                        >
                                            {payment.transaction_id ?? '—'}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </SettingsSection>

                    {subscriptions.length > 1 ? (
                        <SettingsSection title="Plan history">
                            <ul className="m-0 list-none space-y-2 p-0">
                                {subscriptions.map((subscription) => (
                                    <li
                                        key={subscription.id}
                                        className="border-hj-border flex flex-wrap items-center justify-between gap-3 border px-4 py-3"
                                    >
                                        <div>
                                            <p className="text-hj-text m-0 text-[14px] font-medium">{subscription.plan?.name ?? 'Plan'}</p>
                                            <p className="text-hj-muted m-0 text-[13px]">
                                                {formatDeadline(subscription.starts_at)}
                                                {subscription.ends_at ? ` → ${formatDeadline(subscription.ends_at)}` : ''}
                                            </p>
                                        </div>
                                        <StatusPill status={subscription.status} />
                                    </li>
                                ))}
                            </ul>
                        </SettingsSection>
                    ) : null}
                </div>
            )}
            {checkoutPlan && overview ? (
                <CheckoutDialog plan={checkoutPlan} details={overview.billing_details} startsAt={nextStart} onClose={() => setCheckoutPlan(null)} />
            ) : null}
        </AppShell>
    );
}
