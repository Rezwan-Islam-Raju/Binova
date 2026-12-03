import { CheckoutDialog } from '@/components/checkout-dialog';
import { useRole } from '@/config/useRole';
import { ApiError } from '@/lib/api-client';
import { formatMoney } from '@/lib/format';
import { getBillingOverview, subscribeToTrial } from '@/pages/billing/api';
import type { BillingOverview, Plan } from '@/pages/billing/types';
import type { SharedData } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

export function SubscriptionRequiredModal() {
    const { billing } = usePage<SharedData>().props;
    const requires = Boolean(billing?.requires_subscription) && !route().current('billing.index');
    const trialAvailable = Boolean(billing?.trial_available);
    const { isOwner } = useRole();

    const [plans, setPlans] = useState<Plan[]>([]);
    const [details, setDetails] = useState<BillingOverview['billing_details']>({});
    const [checkoutPlan, setCheckoutPlan] = useState<Plan | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [busyPlanId, setBusyPlanId] = useState<number | null>(null);

    useEffect(() => {
        if (!requires || !isOwner) return;
        let cancelled = false;

        async function load() {
            setLoading(true);
            setError(null);
            try {
                const overview = await getBillingOverview();
                if (!cancelled) {
                    setPlans(overview.plans);
                    setDetails(overview.billing_details);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err instanceof ApiError ? err.message : 'Could not load plans.');
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        void load();
        return () => {
            cancelled = true;
        };
    }, [requires, isOwner]);

    if (!requires) return null;

    if (checkoutPlan) return <CheckoutDialog plan={checkoutPlan} details={details} onClose={() => setCheckoutPlan(null)} />;

    async function onSelectPlan(plan: Plan) {
        setBusyPlanId(plan.id);
        setError(null);
        try {
            if (plan.is_trial) {
                await subscribeToTrial(plan.id);
                router.reload();
                return;
            }

            setCheckoutPlan(plan);
        } catch (err) {
            if (!(err instanceof ApiError)) setError('Could not start this plan.');
        } finally {
            setBusyPlanId(null);
        }
    }

    return (
        <div className="bg-hj-overlay fixed inset-0 z-[100] flex items-center justify-center px-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="subscription-required-title"
                className="border-hj-border bg-hj-card max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-none border p-6"
            >
                <h2 id="subscription-required-title" className="font-display text-hj-text text-2xl font-semibold tracking-tight">
                    Choose a plan to continue
                </h2>
                <p className="text-hj-muted mt-2 text-[13px]">
                    {isOwner
                        ? 'Your company needs an active subscription before using HireJudge. Pick a plan below — this step cannot be skipped.'
                        : 'Your company needs an active subscription before using HireJudge. Ask your company owner to choose a plan, then reload this page.'}
                </p>

                {error ? (
                    <div className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft mt-4 rounded-none border px-4 py-3 text-[13px]">
                        {error}
                    </div>
                ) : null}

                {!isOwner ? null : loading ? (
                    <p className="text-hj-muted mt-6 font-mono text-[12px] tracking-[0.06em] uppercase">Loading plans…</p>
                ) : (
                    <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                        {plans.map((plan) => {
                            const features = plan.features;
                            const busy = busyPlanId === plan.id;
                            const trialLocked = plan.is_trial && !trialAvailable;
                            return (
                                <div key={plan.id} className="border-hj-border bg-hj-elevated flex flex-col border p-5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className="font-display text-hj-text text-lg font-semibold tracking-tight">{plan.name}</p>
                                        {plan.badge ? (
                                            <span className="bg-hj-brand text-hj-paper-ink px-2 py-0.5 font-mono text-[10px] tracking-[0.06em] uppercase">
                                                {plan.badge}
                                            </span>
                                        ) : null}
                                    </div>
                                    <p className="font-display text-hj-text mt-2 text-[22px] font-semibold tracking-tight">
                                        {formatMoney(plan.price, plan.currency || 'USD')}
                                        <span className="text-hj-muted font-mono text-[11px] font-normal tracking-[0.06em] uppercase">
                                            {plan.billing_cycle ? ` / ${plan.billing_cycle}` : ''}
                                        </span>
                                    </p>
                                    {plan.description ? <p className="text-hj-muted-2 mt-1 text-[12px]">{plan.description}</p> : null}
                                    <ul className="mt-4 flex-1 space-y-1.5">
                                        {features.slice(0, 6).map((feature) => (
                                            <li key={feature} className="text-hj-muted text-[12px]">
                                                · {feature}
                                            </li>
                                        ))}
                                    </ul>
                                    <button
                                        type="button"
                                        disabled={busy || trialLocked}
                                        onClick={() => void onSelectPlan(plan)}
                                        className={`mt-5 flex h-10 w-full items-center justify-center rounded-none font-mono text-[12px] tracking-[0.06em] uppercase transition disabled:opacity-60 ${
                                            trialLocked
                                                ? 'border-hj-text/20 text-hj-muted border'
                                                : 'bg-hj-brand text-hj-paper-ink hover:bg-hj-brand-hover'
                                        }`}
                                    >
                                        {trialLocked
                                            ? 'Trial already used'
                                            : busy
                                              ? plan.is_trial
                                                  ? 'Starting…'
                                                  : 'Opening…'
                                              : plan.is_trial
                                                ? 'Start trial'
                                                : 'Subscribe'}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
