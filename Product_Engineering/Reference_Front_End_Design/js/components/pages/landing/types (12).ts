export type ContactTopic = 'pricing' | 'product' | 'account' | 'other';

export type ContactPayload = {
    name: string;
    email: string;
    topic: ContactTopic | '';
    message: string;
    website: string;
};

export type ContactMessageResult = {
    id: number;
    name: string;
    email: string;
    topic: ContactTopic;
    created_at: string | null;
};

export type LandingPlan = {
    price: string | number;
    compare_at_price: string | number | null;
    currency: string | null;
    billing_cycle: string | null;
    is_trial: boolean;
    trial_days: number | null;
};
