import { SITE_SCROLL_MT } from '@/components/common/site-header';
import { useLandingReveal } from '@/components/landing/use-landing-reveal';
import { usePlanFacts } from '@/components/landing/use-plan-facts';
import { cn } from '@/lib/utils';
import { landingContainer, landingCtaHeight, landingCtaPrimary } from '@/pages/landing/styles';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

export type LandingTone = 'ink' | 'paper';

const SURFACE: Record<LandingTone, string> = {
    ink: 'bg-hj-ink-surface text-hj-on-ink',
    paper: 'bg-hj-paper text-hj-paper-ink',
};

const TONE_MUTED: Record<LandingTone, string> = {
    ink: 'text-hj-on-ink-soft',
    paper: 'text-hj-paper-muted',
};

const TONE_EYEBROW: Record<LandingTone, string> = {
    ink: 'text-hj-on-ink-muted',
    paper: 'text-hj-paper-muted',
};

const TONE_ACCENT: Record<LandingTone, string> = {
    ink: 'text-hj-ink-accent',
    paper: 'text-hj-paper-brand-deep',
};

export const TONE_RULE: Record<LandingTone, string> = {
    ink: 'border-hj-on-ink/15',
    paper: 'border-hj-paper-ink/15',
};

export const eyebrowClass = 'm-0 font-mono text-[12px] uppercase leading-none tracking-[0.06em]';

export function LandingSection({ id, tone, className, children }: { id?: string; tone: LandingTone; className?: string; children: ReactNode }) {
    return (
        <section id={id} className={cn(id && SITE_SCROLL_MT, 'relative font-sans', SURFACE[tone], className)}>
            <div className={cn(landingContainer, 'py-section')}>{children}</div>
        </section>
    );
}

export function SectionIntro({
    tone,
    eyebrow,
    title,
    accent,
    lede,
    className,
}: {
    tone: LandingTone;
    eyebrow: string;
    title: string;
    accent?: string;
    lede?: ReactNode;
    className?: string;
}) {
    const reveal = useLandingReveal<HTMLDivElement>();

    return (
        <div ref={reveal.ref} className={cn(reveal.className, className)}>
            <p className={cn(eyebrowClass, TONE_EYEBROW[tone])}>{eyebrow}</p>
            <h2 className="text-h2 font-display m-0 mt-5 max-w-[15em] font-bold sm:mt-7">
                <span className="block">{title}</span>
                {accent ? <span className={cn('mt-1 block', TONE_ACCENT[tone])}>{accent}</span> : null}
            </h2>
            {lede ? <p className={cn('text-lede m-0 mt-5 max-w-[36rem] sm:mt-6', TONE_MUTED[tone])}>{lede}</p> : null}
        </div>
    );
}

export function SectionCta({ tone, className }: { tone: LandingTone; className?: string }) {
    const { auth } = usePage<SharedData>().props;
    const { trialDays } = usePlanFacts();

    return (
        <div className={cn('mt-10 flex flex-wrap items-center gap-x-5 gap-y-3 sm:mt-12', className)}>
            <Link href={auth.user ? route('dashboard') : route('register')} className={cn(landingCtaPrimary, landingCtaHeight, 'px-6')}>
                {auth.user ? 'Open dashboard' : `Start ${trialDays}-day free trial`}
            </Link>
            {auth.user ? null : <p className={cn('m-0 text-sm', TONE_MUTED[tone])}>No credit card · Cancel anytime</p>}
        </div>
    );
}
