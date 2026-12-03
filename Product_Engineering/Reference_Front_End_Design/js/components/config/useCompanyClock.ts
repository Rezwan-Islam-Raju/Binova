import type { SharedData } from '@/types';
import { usePage } from '@inertiajs/react';

export function useCompanyClock() {
    const timezone = usePage<SharedData>().props.auth.user?.timezone || undefined;
    const now = new Intl.DateTimeFormat('sv-SE', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
    }).format(new Date());

    return { timezone: timezone ?? 'your local time', now, today: now.slice(0, 10) };
}
