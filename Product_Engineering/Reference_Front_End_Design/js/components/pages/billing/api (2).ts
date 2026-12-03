import type { BillingOverview, CheckoutDetails, CheckoutSession, Subscription } from './types';

import { apiRequest } from '@/lib/api-client';

export async function getBillingOverview() {
    return apiRequest<BillingOverview>('/billing', {
        auth: true,
    });
}

export async function subscribeToTrial(planId: number) {
    return apiRequest<Subscription>('/billing/subscribe', {
        method: 'POST',
        auth: true,
        body: { plan_id: planId },
    });
}

export async function startCheckout(planId: number, details: CheckoutDetails) {
    return apiRequest<CheckoutSession>('/billing/checkout', {
        method: 'POST',
        auth: true,
        body: { plan_id: planId, ...details },
        silent: true,
    });
}
