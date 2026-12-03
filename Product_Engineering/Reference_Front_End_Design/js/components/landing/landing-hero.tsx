import { SITE_SCROLL_MT } from '@/components/common/site-header';
import { ShortlistCard } from '@/components/landing/landing-mockups';
import { eyebrowClass } from '@/components/landing/landing-section';
import { usePlanFacts } from '@/components/landing/use-plan-facts';
import { cn } from '@/lib/utils';
import { landingContainer, landingCtaHeight, landingCtaPrimary } from '@/pages/landing/styles';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';

const ghostCta =
    'inline-flex items-center justify-center rounded-none border border-hj-on-ink/25 bg-transparent px-5 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-on-ink transition hover:border-hj-on-ink/50';

export function LandingHero() {
    const { auth } = usePage<SharedData>().props;
    const isAuthed = Boolean(auth.user);
    const { trialDays, monthly, money } = usePlanFacts();
    const TRUST = ['No credit card', 'Cancel anytime', `${money(monthly)}/month after the trial`];

    return (
        <section
            id="top"
            className={cn(SITE_SCROLL_MT, 'bg-hj-ink-surface text-hj-on-ink relative flex min-h-svh flex-col overflow-hidden font-sans')}
        >
            <div className={cn(landingContainer, 'flex flex-1 flex-col justify-center pt-[calc(3.5rem+clamp(2rem,6svh,4.5rem))] pb-12 sm:pb-16')}>
                <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(19rem,23rem)] lg:gap-16 xl:gap-20">
                    <div>
                        <p className={cn(eyebrowClass, 'text-hj-on-ink-muted')}>AI-powered hiring, from application to hire</p>
                        <h1 className="text-display font-display m-0 mt-6 max-w-[13em] font-bold sm:mt-8">
                            <span className="block">Hire the right person</span>
                            <span className="text-hj-ink-accent mt-1 block">without reading every resume.</span>
                        </h1>
                        <p className="text-lede text-hj-on-ink-soft m-0 mt-5 max-w-[30rem] sm:mt-6">
                            HireJudge screens, shortlists and keeps every candidate informed, so you only meet the right people.
                        </p>
                        <div className="mt-8 flex flex-col items-stretch gap-3 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
                            {isAuthed ? (
                                <Link href={route('dashboard')} className={cn(landingCtaPrimary, landingCtaHeight, 'px-6')}>
                                    Open dashboard
                                </Link>
                            ) : (
                                <Link href={route('register')} className={cn(landingCtaPrimary, landingCtaHeight, 'px-6')}>
                                    Start {trialDays}-day free trial
                                </Link>
                            )}
                            <a href="#how-it-works" className={cn(ghostCta, landingCtaHeight, 'px-5')}>
                                See how it works
                            </a>
                        </div>
                        {!isAuthed ? (
                            <ul className="text-hj-on-ink-muted m-0 mt-6 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 font-mono text-[12px] tracking-[0.06em] uppercase">
                                {TRUST.map((item) => (
                                    <li key={item} className="flex items-center gap-2">
                                        <span aria-hidden="true" className="text-hj-ink-accent">
                                            ✓
                                        </span>
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        ) : null}
                    </div>

                    <aside aria-label="Example: applicants ranked by AI match score" className="w-full max-w-md">
                        <ShortlistCard on="ink" />
                        <p className="text-hj-on-ink-muted m-0 mt-3 font-mono text-[12px] tracking-[0.06em] uppercase">
                            Scored, ranked and shortlisted for you.
                        </p>
                    </aside>
                </div>
            </div>
        </section>
    );
}
