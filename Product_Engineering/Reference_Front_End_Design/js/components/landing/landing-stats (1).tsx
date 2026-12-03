import { TONE_RULE } from '@/components/landing/landing-section';
import { useInViewOnce } from '@/components/landing/use-in-view';
import { cn } from '@/lib/utils';
import { landingContainer } from '@/pages/landing/styles';
import { useEffect, useState } from 'react';

const STATS = [
    { value: 77, label: 'Companies hiring with HireJudge' },
    { value: 145, label: 'Hires handled end to end' },
    { value: 4000, label: 'Candidates screened and managed' },
] as const;

const DURATION = 1400;

function useCountUp(target: number, start: boolean) {
    const [value, setValue] = useState(0);

    useEffect(() => {
        if (!start) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setValue(target);
            return;
        }

        let frame = 0;
        const began = performance.now();
        const tick = (now: number) => {
            const progress = Math.min(1, (now - began) / DURATION);
            setValue(Math.round(target * (1 - Math.pow(1 - progress, 3))));
            if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);

        return () => cancelAnimationFrame(frame);
    }, [start, target]);

    return value;
}

function Stat({ value, label, start }: { value: number; label: string; start: boolean }) {
    const shown = useCountUp(value, start);

    return (
        <li>
            <p className="font-display m-0 text-[clamp(2rem,2.4vw+1.2rem,3rem)] leading-none font-bold tracking-[-0.04em] tabular-nums">
                {shown.toLocaleString('en-US')}
                <span className="text-hj-ink-accent">+</span>
            </p>
            <p className="text-hj-on-ink-muted m-0 mt-2 font-mono text-[12px] tracking-[0.06em] uppercase">{label}</p>
        </li>
    );
}

export function LandingStats() {
    const { ref, inView } = useInViewOnce<HTMLUListElement>('0px 0px -10% 0px', 0.4);

    return (
        <section aria-label="HireJudge in numbers" className={cn('bg-hj-ink-surface text-hj-on-ink border-t border-b font-sans', TONE_RULE.ink)}>
            <div className={landingContainer}>
                <ul ref={ref} className="m-0 grid list-none gap-x-8 gap-y-8 p-0 py-10 sm:grid-cols-3 sm:py-12">
                    {STATS.map((stat) => (
                        <Stat key={stat.label} value={stat.value} label={stat.label} start={inView} />
                    ))}
                </ul>
            </div>
        </section>
    );
}
