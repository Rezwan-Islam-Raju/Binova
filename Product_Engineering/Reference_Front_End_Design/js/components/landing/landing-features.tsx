import { CandidateReportCard, EmailCard, InterviewCard } from '@/components/landing/landing-mockups';
import { LandingSection, SectionCta, SectionIntro, TONE_RULE, eyebrowClass } from '@/components/landing/landing-section';
import { useLandingReveal } from '@/components/landing/use-landing-reveal';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

const FEATURES: { eyebrow: string; title: string; points: string[]; visual: ReactNode }[] = [
    {
        eyebrow: 'AI scoring',
        title: 'Know why someone fits, not just who.',
        points: ['One score out of 100 for every CV and answer', 'Matched skills and missing requirements, in plain words'],
        visual: <CandidateReportCard on="ink" />,
    },
    {
        eyebrow: 'Interviews & reminders',
        title: 'Book it once, everyone gets the details.',
        points: ['Calendar invites for the candidate and the panel', 'A reminder the day before, then ratings and feedback'],
        visual: <InterviewCard on="ink" />,
    },
    {
        eyebrow: 'Candidate emails',
        title: 'Nobody is left in the dark.',
        points: ['11 editable templates, from received to hired', 'Sent for you, from your own company address'],
        visual: <EmailCard on="ink" />,
    },
];

function FeatureRow({ feature, flip }: { feature: (typeof FEATURES)[number]; flip: boolean }) {
    const reveal = useLandingReveal<HTMLDivElement>();

    return (
        <div
            ref={reveal.ref}
            className={cn(
                'grid items-center gap-8 border-t py-10 sm:gap-10 sm:py-14 lg:grid-cols-2 lg:gap-16 lg:py-16 xl:gap-24',
                TONE_RULE.ink,
                reveal.className,
            )}
        >
            <div className={cn(flip && 'lg:order-2')}>
                <p className={cn(eyebrowClass, 'text-hj-ink-accent')}>{feature.eyebrow}</p>
                <h3 className="text-h3 font-display m-0 mt-4 max-w-[16em] font-bold sm:mt-5">{feature.title}</h3>
                <ul className="m-0 mt-6 list-none space-y-3 p-0">
                    {feature.points.map((point) => (
                        <li key={point} className="text-hj-on-ink-soft flex gap-3 text-[1rem] leading-[1.55]">
                            <span aria-hidden="true" className="text-hj-ink-accent">
                                ✓
                            </span>
                            {point}
                        </li>
                    ))}
                </ul>
            </div>
            <div className={cn('w-full max-w-md justify-self-center lg:justify-self-stretch', flip && 'lg:order-1')}>{feature.visual}</div>
        </div>
    );
}

export function LandingFeatures() {
    return (
        <LandingSection id="features" tone="ink">
            <SectionIntro tone="ink" eyebrow="See it in action" title="What it looks like" accent="inside HireJudge." className="mb-8 sm:mb-12" />

            {FEATURES.map((feature, index) => (
                <FeatureRow key={feature.eyebrow} feature={feature} flip={index % 2 === 1} />
            ))}

            <SectionCta tone="ink" />
        </LandingSection>
    );
}
