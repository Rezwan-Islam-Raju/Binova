import { usePlanFacts } from '@/components/landing/use-plan-facts';
import { cn } from '@/lib/utils';
import { landingCtaPrimary } from '@/pages/landing/styles';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

export function LandingStickyCta() {
    const { auth } = usePage<SharedData>().props;
    const { trialDays } = usePlanFacts();
    const [show, setShow] = useState(false);

    useEffect(() => {
        const seen = new Set<Element>();
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => (entry.isIntersecting ? seen.add(entry.target) : seen.delete(entry.target)));
            setShow(seen.size === 0);
        });
        document.querySelectorAll('#top, #pricing, #start, footer').forEach((element) => observer.observe(element));
        return () => observer.disconnect();
    }, []);

    if (auth.user) return null;

    return (
        <div
            aria-hidden={!show}
            className={cn(
                'bg-hj-ink-surface border-hj-on-ink/15 fixed inset-x-0 bottom-0 z-40 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform md:hidden',
                show ? 'translate-y-0' : 'translate-y-full',
            )}
        >
            <Link href={route('register')} tabIndex={show ? 0 : -1} className={cn(landingCtaPrimary, 'h-11 w-full')}>
                Start {trialDays}-day free trial
            </Link>
        </div>
    );
}
