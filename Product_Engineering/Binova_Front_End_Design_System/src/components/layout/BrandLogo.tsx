import { cn } from '@/lib/utils';

/** Binova mark: a box with two stock layers; the orange layer is the older FIFO item. */
export function BrandMark({ className = 'h-5 w-5' }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden>
            <rect x="3" y="3" width="18" height="18" stroke="currentColor" strokeWidth="1.8" />
            <rect x="7" y="13" width="10" height="4" fill="var(--sb-brand)" />
            <rect x="7" y="8" width="10" height="3" fill="currentColor" />
        </svg>
    );
}

export function BrandLogo({ className, nameClassName }: { className?: string; nameClassName?: string }) {
    return (
        <span className={cn('inline-flex items-center gap-2.5', className)}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-sb-text/25 text-sb-text">
                <BrandMark />
            </span>
            <span className={cn('truncate font-display text-[15px] tracking-[-0.03em] text-sb-text', nameClassName)}>Binova</span>
        </span>
    );
}
