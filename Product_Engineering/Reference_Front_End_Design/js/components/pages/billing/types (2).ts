export type Plan = {
    id: number;
    name: string;
    slug: string;
    description?: string | null;
    price: number | string;
    compare_at_price?: number | string | null;
    discount_percent?: number | string | null;
    currency?: string | null;
    billing_cycle?: string | null;
    is_trial: boolean;
    trial_days?: number | null;
    features: string[];
    max_jobs?: number | null;
    badge?: string | null;
    is_active?: boolean;
    sort_order?: number;
};
export type Subscription = {
    id: number;
    status: string;
    starts_at?: string | null;
    ends_at?: string | null;
    provider?: string | null;
    plan?: Plan | null;
    created_at?: string | null;
};
export type Payment = {
    id: number;
    amount: number | string;
    currency?: string | null;
    charged_amount?: number | string | null;
    charged_currency?: string | null;
    payment_method?: string | null;
    transaction_id?: string | null;
    checkout_session_id?: string | null;
    provider?: string | null;
    status: string;
    paid_at?: string | null;
    plan?: Plan | null;
    subscription?: Subscription | null;
    created_at?: string | null;
};
export type CheckoutDetails = {
    phone: string;
    country: string;
};
export type BillingOverview = {
    subscription: Subscription | null;
    upcoming: Subscription | null;
    subscriptions: Subscription[];
    plans: Plan[];
    payments: Payment[];
    trial_available: boolean;
    requires_subscription: boolean;
    open_jobs: number;
    billing_details: { phone?: string | null; country?: string | null };
};
export type CheckoutSession = {
    checkout_url: string;
};
export type Receipt = {
    id: number;
    number: string;
    amount: number | string;
    currency: string;
    charged_amount?: number | string | null;
    charged_currency?: string | null;
    payment_method?: string | null;
    transaction_id?: string | null;
    reference?: string | null;
    paid_at?: string | null;
    plan: { name?: string | null; billing_cycle?: string | null };
    period: { starts_at?: string | null; ends_at?: string | null };
    company: { name?: string | null; address?: string | null; country?: string | null };
};
