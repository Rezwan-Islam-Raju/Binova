'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Toaster, toast as sonnerToast } from 'sonner';
import { initials, statusLabel, statusTone } from '@/lib/format';
import { cn } from '@/lib/utils';
import { alertErrorClass, inlineLinkClass, primaryButtonClass } from './styles';

/* ---------- Status pill ---------- */
const PILL_TONES = {
    success: 'border-sb-success-border bg-sb-success-bg text-sb-success',
    danger: 'border-sb-danger-border bg-sb-danger-bg text-sb-danger',
    brand: 'border-sb-brand-border bg-sb-brand-bg text-sb-brand-tint-text',
    info: 'border-sb-border-strong bg-sb-elevated text-sb-text',
    neutral: 'border-sb-border text-sb-muted',
} as const;

export function StatusPill({ status, label }: { status: string; label?: string }) {
    return (
        <span
            className={cn(
                'inline-flex rounded-none border px-2 py-0.5 font-mono text-[11px] font-normal tracking-[0.06em] whitespace-nowrap uppercase',
                PILL_TONES[statusTone(status)],
            )}
        >
            {label ?? statusLabel(status)}
        </span>
    );
}

/* ---------- Avatar (the only round element) ---------- */
export function Avatar({ name, src, className = 'h-8 w-8 text-[11px]' }: { name: string; src?: string | null; className?: string }) {
    // eslint-disable-next-line @next/next/no-img-element
    if (src) return <img src={src} alt={name} title={name} className={cn('shrink-0 rounded-full object-cover', className)} />;
    return (
        <div className={cn('flex shrink-0 items-center justify-center rounded-full bg-sb-border-strong font-medium text-sb-text', className)} title={name}>
            {initials(name)}
        </div>
    );
}

/* ---------- Skeleton loading: gently pulsing blocks ---------- */
export function Skeleton({ className, tone = 'dark' }: { className?: string; tone?: 'dark' | 'light' }) {
    return <div aria-hidden className={cn('animate-pulse rounded-none', tone === 'light' ? 'bg-sb-border' : 'bg-sb-border-soft', className)} />;
}

export function SkeletonText({ className = 'h-3.5 w-28' }: { className?: string }) {
    return <Skeleton className={className} />;
}

/** While the table is loading */
export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
    return (
        <div aria-busy="true" className="border border-sb-border bg-sb-card">
            <div className="flex gap-6 border-b border-sb-border px-6 py-3">
                {Array.from({ length: cols }).map((_, i) => (
                    <SkeletonText key={i} className={cn('h-3', i === 0 ? 'w-40' : 'w-16')} />
                ))}
            </div>
            <div className="divide-y divide-sb-border-soft">
                {Array.from({ length: rows }).map((_, r) => (
                    <div key={r} className="flex items-center gap-6 px-6 py-4">
                        <div className="flex-1 space-y-2">
                            <SkeletonText className="h-4 w-48" />
                            <SkeletonText className="h-3 w-32" />
                        </div>
                        {Array.from({ length: cols - 1 }).map((_, c) => (
                            <SkeletonText key={c} className="h-4 w-16" />
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}

/** While the dashboard is loading */
export function DashboardSkeleton() {
    return (
        <div aria-busy="true" className="space-y-6">
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="space-y-3 border border-sb-border bg-sb-card px-5 py-4">
                        <SkeletonText className="h-3 w-24" />
                        <SkeletonText className="h-7 w-20" />
                        <SkeletonText className="h-3 w-28" />
                    </div>
                ))}
            </div>
            <div className="space-y-3 border border-sb-border bg-sb-card p-5">
                {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-14 w-full" />
                ))}
            </div>
        </div>
    );
}

/* ---------- Empty state and error ---------- */
export function EmptyState({
    title,
    description,
    actionLabel,
    onAction,
}: {
    title: string;
    description: string;
    actionLabel?: string;
    onAction?: () => void;
}) {
    return (
        <div className="border border-sb-border bg-sb-card px-6 py-12 text-center">
            <p className="m-0 text-[15px] font-medium text-sb-text">{title}</p>
            <p className="m-0 mt-1 text-[14px] text-sb-muted">{description}</p>
            {actionLabel && onAction ? (
                <button type="button" onClick={onAction} className={cn(primaryButtonClass, 'mx-auto mt-4')}>
                    {actionLabel}
                </button>
            ) : null}
        </div>
    );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
    return (
        <div role="alert" className="border border-sb-danger-border bg-sb-danger-bg px-4 py-4 text-[14px] text-sb-danger-soft">
            <p className="m-0">{message}</p>
            {onRetry ? (
                <button type="button" onClick={onRetry} className={cn(inlineLinkClass, 'mt-1 inline-block py-3')}>
                    Try again
                </button>
            ) : null}
        </div>
    );
}

export function FormError({ message }: { message: string | null }) {
    return message ? (
        <p role="alert" className={alertErrorClass}>
            {message}
        </p>
    ) : null;
}

/* ---------- Toast: bottom on desktop, top on mobile ---------- */
export function ToastHost() {
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const mq = window.matchMedia('(max-width: 639px)');
        const update = () => setIsMobile(mq.matches);
        update();
        mq.addEventListener('change', update);
        return () => mq.removeEventListener('change', update);
    }, []);

    return (
        <Toaster
            position={isMobile ? 'top-center' : 'bottom-center'}
            richColors={false}
            closeButton
            toastOptions={{
                duration: 4200,
                classNames: {
                    toast: 'rounded-none border px-4 py-3 font-mono text-xs uppercase tracking-[0.04em] shadow-none',
                    error: '!border-[color:var(--sb-danger-border)] !bg-[color:var(--sb-danger-bg)] !text-[color:var(--sb-danger-soft)]',
                    success: '!border-[color:var(--sb-success-border)] !bg-[color:var(--sb-success-bg)] !text-[color:var(--sb-success)]',
                    title: 'font-medium',
                    closeButton: '!border-[color:var(--sb-border)] !bg-[color:var(--sb-elevated)] !text-[color:var(--sb-muted)]',
                },
            }}
        />
    );
}

export function toastSuccess(message: string) {
    sonnerToast.success(message, { id: `success:${message}` });
}

export function toastError(message: string) {
    sonnerToast.error(message, { id: `error:${message}` });
}

/* ---------- Page-change loading bar: a 2px orange strip at the very top ---------- */
export function RouteProgress() {
    const pathname = usePathname();
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        setVisible(true);
        const timer = window.setTimeout(() => setVisible(false), 450);
        return () => window.clearTimeout(timer);
    }, [pathname]);

    return (
        <div aria-hidden className={cn('pointer-events-none fixed inset-x-0 top-0 z-[10000] h-[2px] overflow-hidden transition-opacity duration-300', visible ? 'opacity-100' : 'opacity-0')}>
            <div className="h-full w-1/2 animate-route-progress bg-sb-brand shadow-[0_0_10px_var(--sb-brand),0_0_5px_var(--sb-brand)]" />
        </div>
    );
}

/** Content gently rises from the bottom when it appears */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
    return (
        <div className={cn('animate-rise-in motion-reduce:animate-none', className)} style={{ animationDelay: `${delay}ms` }}>
            {children}
        </div>
    );
}
