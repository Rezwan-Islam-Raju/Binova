import { FormDialog, FormField, fieldClass, fieldHintClass, inlineLinkClass } from '@/components/ui';
import { ApiError } from '@/lib/api-client';
import { formatDeadline, formatMoney } from '@/lib/format';
import { startCheckout } from '@/pages/billing/api';
import type { BillingOverview, CheckoutDetails, Plan } from '@/pages/billing/types';
import { validateCheckoutDetails } from '@/pages/billing/validation';
import { useState, type FormEvent } from 'react';

const CYCLE_UNITS: Record<string, string> = { monthly: 'month', yearly: 'year' };

export function CheckoutDialog({
    plan,
    details,
    startsAt,
    onClose,
}: {
    plan: Plan;
    details: BillingOverview['billing_details'];
    startsAt?: string | null;
    onClose: () => void;
}) {
    const [form, setForm] = useState<CheckoutDetails>({ phone: details.phone ?? '', country: details.country ?? '' });
    const [editing, setEditing] = useState(!details.phone || !details.country);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const price = formatMoney(plan.price, 'USD');

    async function onSubmit(event: FormEvent) {
        event.preventDefault();
        const invalid = validateCheckoutDetails(form);
        if (invalid) {
            setEditing(true);
            setError(invalid);
            return;
        }
        setBusy(true);
        setError(null);
        try {
            const session = await startCheckout(plan.id, { phone: form.phone.trim(), country: form.country.trim() });
            window.location.href = session.checkout_url;
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Could not open the payment page. Please try again.');
            setBusy(false);
        }
    }

    return (
        <FormDialog
            title={`Pay for ${plan.name}`}
            description="You'll pay on SSLCommerz's secure page, then come right back here."
            busy={busy}
            error={error}
            submitLabel={`Pay ${price}`}
            busyLabel="Opening payment page…"
            closeLabel="Cancel"
            onSubmit={(event) => void onSubmit(event)}
            onClose={onClose}
        >
            <dl className="border-hj-border m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 border p-4 text-[14px]">
                <dt className="text-hj-muted">Total</dt>
                <dd className="text-hj-text m-0 font-medium">
                    {price} / {CYCLE_UNITS[plan.billing_cycle ?? ''] ?? plan.billing_cycle}
                </dd>
                <dt className="text-hj-muted">Starts</dt>
                <dd className="text-hj-text m-0">{startsAt ? `${formatDeadline(startsAt)}, after the time you've already paid for` : 'Today'}</dd>
                <dt className="text-hj-muted">Pay with</dt>
                <dd className="text-hj-text m-0">Visa, Mastercard, or American Express</dd>
            </dl>
            {editing ? (
                <>
                    <FormField id="checkout-phone" label="Phone" hint="The payment page asks for a phone number.">
                        <input
                            id="checkout-phone"
                            type="tel"
                            autoComplete="tel"
                            value={form.phone}
                            onChange={(event) => setForm({ ...form, phone: event.target.value })}
                            className={fieldClass}
                        />
                    </FormField>
                    <FormField id="checkout-country" label="Country">
                        <input
                            id="checkout-country"
                            autoComplete="country-name"
                            value={form.country}
                            onChange={(event) => setForm({ ...form, country: event.target.value })}
                            className={fieldClass}
                        />
                    </FormField>
                </>
            ) : (
                <p className="text-hj-muted m-0 flex flex-wrap items-center gap-x-3 text-[14px]">
                    <span>
                        Billing details: {form.phone} · {form.country}
                    </span>
                    <button type="button" onClick={() => setEditing(true)} className={inlineLinkClass}>
                        Change
                    </button>
                </p>
            )}
            <p className={fieldHintClass}>The payment page may show the amount in BDT. Your bank converts it.</p>
        </FormDialog>
    );
}
