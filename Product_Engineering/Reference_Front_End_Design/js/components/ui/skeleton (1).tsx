import { cn } from '@/lib/utils';

export function Skeleton({ className, tone = 'dark' }: { className?: string; tone?: 'dark' | 'light' }) {
    return <div aria-hidden className={cn('animate-pulse rounded-none', tone === 'light' ? 'bg-hj-border' : 'bg-hj-border-soft', className)} />;
}
