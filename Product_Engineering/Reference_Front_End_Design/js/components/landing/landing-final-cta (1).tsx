import { eyebrowClass } from '@/components/landing/landing-section';
import { useLandingReveal } from '@/components/landing/use-landing-reveal';
import { usePlanFacts } from '@/components/landing/use-plan-facts';
import { cn } from '@/lib/utils';
import { landingContainer, landingCtaHeight } from '@/pages/landing/styles';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';

const inkCta =
    'inline-flex items-center justify-center bg-hj-paper-ink px-6 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-on-media transition hover:bg-hj-paper-ink-soft outline-none focus-visible:ring-2 focus-visible:ring-hj-paper-ink focus-visible:ring-offset-2 focus-visible:ring-offset-hj-brand';

export function LandingFinalCta() {
    const content = useLandingReveal<HTMLDivElement>();
    const { auth } = usePage<SharedData>().props;
    const isAuthed = Boolean(auth.user);
    const { trialDays } = usePlanFacts();

    return (
        <section id="start" className="bg-hj-brand text-hj-paper-ink relative font-sans">
            <div className={cn(landingContainer, 'py-section')}>
                <div ref={content.ref} className={cn('flex flex-col gap-8 md:flex-row md:items-end md:justify-between', content.className)}>
                    <div>
                        <p className={cn(eyebrowClass, 'text-hj-paper-ink/70')}>{isAuthed ? 'Continue hiring' : 'HireJudge'}</p>
                        <h2 className="text-h2 font-display m-0 mt-5 max-w-[14em] font-bold sm:mt-6">Stop managing hiring chaos.</h2>
                        <p className="text-lede text-hj-paper-ink/80 m-0 mt-5 max-w-[34rem]">
                            {isAuthed
                                ? 'Your workspace is ready. Post a job and let HireJudge rank the applicants.'
                                : 'Spend less time reading resumes. Spend more time hiring the right people.'}
                        </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-stretch gap-4 sm:items-start">
                        {isAuthed ? (
                            <Link href={route('dashboard')} className={cn(inkCta, landingCtaHeight)}>
                                Open dashboard
                            </Link>
                        ) : (
                            <>
                                <Link href={route('register')} className={cn(inkCta, landingCtaHeight)}>
                                    Start {trialDays}-day free trial
                                </Link>
                                <p className="text-hj-paper-ink/80 m-0 text-sm">
                                    Already have an account?{' '}
                                    <Link href={route('login')} className="text-hj-paper-ink font-medium underline decoration-2 underline-offset-4">
                                        Sign in
                                    </Link>
                                </p>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
