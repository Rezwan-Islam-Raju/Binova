import type { LandingPlan } from '@/pages/landing/types';
import { usePage } from '@inertiajs/react';

export function usePlanFacts() {
    const plans = usePage<{ plans?: LandingPlan[] }>().props.plans ?? [];
    const paid = (cycle: string) => plans.find((plan) => !plan.is_trial && plan.billing_cycle === cycle);
    const monthly = Number(paid('monthly')?.price ?? 29);
    const yearly = Number(paid('yearly')?.price ?? 278);
    const compare = Number(paid('yearly')?.compare_at_price ?? monthly * 12);
    const currency = paid('monthly')?.currency ?? 'USD';

    return {
        trialDays: plans.find((plan) => plan.is_trial)?.trial_days ?? 14,
        monthly,
        yearly,
        yearlySave: compare > yearly ? Math.round((1 - yearly / compare) * 100) : 0,
        money: (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount),
    };
}
