import { LandingSection, SectionIntro, TONE_RULE, eyebrowClass } from '@/components/landing/landing-section';
import { useLandingReveal } from '@/components/landing/use-landing-reveal';
import { usePlanFacts } from '@/components/landing/use-plan-facts';
import { cn } from '@/lib/utils';
import { landingCtaHeight, landingCtaPrimary } from '@/pages/landing/styles';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';

const INCLUDED = [
    'AI scoring and ranked shortlists',
    'Your own careers page',
    'Interviews, invites and reminders',
    'Candidate emails at every step',
    'Your whole team, no extra cost',
    'Hiring dashboard and funnel',
] as const;

export function LandingPricing() {
    const plans = useLandingReveal<HTMLDivElement>();
    const included = useLandingReveal<HTMLDivElement>();
    const { auth } = usePage<SharedData>().props;
    const isAuthed = Boolean(auth.user);
    const { trialDays, monthly, yearly, yearlySave, money } = usePlanFacts();
    const PLANS = [
        {
            id: 'trial',
            name: 'Free trial',
            price: money(0),
            cadence: `for ${trialDays} days`,
            detail: 'Try everything. No credit card needed.',
            cta: 'Start free trial',
            highlight: false,
        },
        {
            id: 'monthly',
            name: 'Monthly',
            price: money(monthly),
            cadence: 'per month',
            detail: 'Billed monthly. Cancel anytime.',
            cta: 'Choose monthly',
            highlight: false,
        },
        {
            id: 'yearly',
            name: 'Yearly',
            price: money(Math.round(yearly / 12)),
            cadence: 'per month, billed yearly',
            detail: `${money(yearly)} per year.${yearlySave ? ` Save ${yearlySave}%.` : ''}`,
            cta: 'Choose yearly',
            highlight: true,
        },
    ];

    return (
        <LandingSection id="pricing" tone="paper">
            <SectionIntro
                tone="paper"
                eyebrow="Pricing"
                title="One simple price."
                accent="Every feature included."
                lede={`Start with a ${trialDays}-day free trial. When it ends, pick monthly or yearly. Unlimited jobs, with no setup fee and no charge per team member.`}
            />

            <div ref={plans.ref} className={cn('mt-10 grid gap-4 sm:mt-14 md:grid-cols-3 lg:gap-5', plans.className)}>
                {PLANS.map((plan) => (
                    <article
                        key={plan.id}
                        className={cn(
                            'relative flex flex-col border p-6 md:p-5 lg:p-7',
                            plan.highlight ? 'border-hj-paper-ink bg-hj-paper-ink text-hj-on-media' : 'border-hj-paper-ink/20 bg-hj-on-media-soft',
                        )}
                    >
                        <div className="flex items-baseline justify-between gap-3">
                            <h3 className="font-display m-0 text-lg font-semibold tracking-[-0.02em]">{plan.name}</h3>
                            {plan.highlight ? (
                                <span className="bg-hj-brand text-hj-paper-ink px-2 py-1 font-mono text-[11px] tracking-[0.06em] uppercase">
                                    Best value
                                </span>
                            ) : null}
                        </div>
                        <p className="m-0 mt-6 flex flex-wrap items-baseline gap-x-2">
                            <span className="font-display text-[clamp(2.25rem,3vw+1rem,2.75rem)] leading-none font-bold tracking-[-0.04em]">
                                {plan.price}
                            </span>
                            <span
                                className={cn(
                                    'font-mono text-[12px] tracking-[0.06em] uppercase',
                                    plan.highlight ? 'text-hj-on-media/60' : 'text-hj-paper-muted',
                                )}
                            >
                                {plan.cadence}
                            </span>
                        </p>
                        <p className={cn('m-0 mt-3 flex-1 text-sm leading-[1.55]', plan.highlight ? 'text-hj-on-media/75' : 'text-hj-paper-muted')}>
                            {plan.detail}
                        </p>
                        <Link
                            href={isAuthed ? route('billing.index') : `${route('register')}?plan=${plan.id}`}
                            className={cn(
                                landingCtaHeight,
                                'mt-6 w-full',
                                plan.highlight
                                    ? landingCtaPrimary
                                    : 'border-hj-paper-ink/30 text-hj-paper-ink hover:border-hj-paper-ink inline-flex items-center justify-center border px-5 font-mono text-[12px] tracking-[0.06em] uppercase transition',
                            )}
                        >
                            {isAuthed ? 'Manage plan' : plan.cta}
                        </Link>
                    </article>
                ))}
            </div>

            <p className="text-hj-paper-muted m-0 mt-5 text-sm">
                Prices in US dollars. Pay by Visa, Mastercard, or American Express, securely through SSLCommerz.
            </p>

            <div ref={included.ref} className={cn('mt-12 border-t pt-8', TONE_RULE.paper, included.className)}>
                <p className={cn(eyebrowClass, 'text-hj-paper-muted')}>Every plan includes</p>
                <ul className="m-0 mt-6 grid list-none gap-x-8 gap-y-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
                    {INCLUDED.map((item) => (
                        <li key={item} className="flex gap-3 text-[0.95rem] leading-[1.5]">
                            <span aria-hidden="true" className="text-hj-paper-brand-deep">
                                ✓
                            </span>
                            {item}
                        </li>
                    ))}
                </ul>
            </div>
        </LandingSection>
    );
}
