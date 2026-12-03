import { LandingSection, SectionCta, SectionIntro } from '@/components/landing/landing-section';
import { useLandingReveal } from '@/components/landing/use-landing-reveal';
import { cn } from '@/lib/utils';

const AUTOPILOT = [
    { step: 'Decides', title: 'It makes the first call', body: 'Set a minimum score. The AI shortlists, and rejects too if you allow it.' },
    { step: 'Writes', title: 'It drafts the job post', body: 'Type a job title. The AI writes the description and screening questions.' },
    { step: 'Sends', title: 'It keeps everyone informed', body: 'The right email and the interview reminder go out on their own.' },
] as const;

export function LandingAutopilot() {
    const cards = useLandingReveal<HTMLUListElement>();

    return (
        <LandingSection id="autopilot" tone="paper">
            <SectionIntro
                tone="paper"
                eyebrow="AI autopilot"
                title="Hiring that"
                accent="runs itself."
                lede="Set it once per job. HireJudge handles the busywork."
            />

            <ul ref={cards.ref} className={cn('bg-hj-paper-ink/15 m-0 mt-10 grid list-none gap-px p-0 sm:mt-14 md:grid-cols-3', cards.className)}>
                {AUTOPILOT.map((item) => (
                    <li key={item.title} className="bg-hj-paper p-6 lg:p-8">
                        <p className="text-hj-paper-brand-deep m-0 font-mono text-[12px] tracking-[0.06em] uppercase">{item.step}</p>
                        <h3 className="font-display m-0 mt-4 text-xl font-semibold tracking-[-0.03em]">{item.title}</h3>
                        <p className="text-hj-paper-muted m-0 mt-3 text-[0.98rem] leading-[1.6]">{item.body}</p>
                    </li>
                ))}
            </ul>

            <p className="font-display border-hj-paper-brand-deep m-0 mt-10 border-l-[3px] pl-4 text-lg leading-snug font-semibold tracking-[-0.02em]">
                You stay in control. Turn autopilot off any time.
            </p>

            <SectionCta tone="paper" />
        </LandingSection>
    );
}
