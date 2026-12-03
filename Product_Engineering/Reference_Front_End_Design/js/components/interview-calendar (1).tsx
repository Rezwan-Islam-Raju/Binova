import { secondaryButtonClass } from '@/components/ui';
import { useCompanyClock } from '@/config/useCompanyClock';
import { interviewDateKey } from '@/lib/format';
import { cn } from '@/lib/utils';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const navButtonClass = cn(secondaryButtonClass, 'h-10 min-w-10 px-3');

export type CalendarEntry = { id?: number; scheduled_at: string; candidate?: string; status?: string };
export type InterviewState = 'upcoming' | 'awaiting' | 'completed' | 'cancelled';

type InterviewCalendarProps = {
    interviews: CalendarEntry[];
    month: Date;
    selected?: string;
    onSelect: (key: string) => void;
    onMonthChange: (month: Date) => void;
};

function parseDate(value: string) {
    return new Date(value.includes('T') ? value : value.replace(' ', 'T'));
}

function startOfMonth(date: Date) {
    return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function dateKeyOf(date: Date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function interviewTime(value: string) {
    const date = parseDate(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function interviewState({ scheduled_at, status }: CalendarEntry, now: string): InterviewState {
    if (status === 'completed') return 'completed';
    if (status === 'cancelled' || status === 'no_show') return 'cancelled';
    return scheduled_at.replace('T', ' ').slice(0, 19) < now ? 'awaiting' : 'upcoming';
}

export const stateChipClass: Record<InterviewState, string> = {
    upcoming: 'border-hj-text text-hj-text',
    awaiting: 'border-hj-danger bg-hj-danger-bg text-hj-text',
    completed: 'border-hj-success text-hj-muted',
    cancelled: 'border-hj-border-strong text-hj-muted line-through',
};

export function InterviewCalendar({ interviews, month, selected, onSelect, onMonthChange }: InterviewCalendarProps) {
    const { now, today } = useCompanyClock();
    const year = month.getFullYear();
    const monthIndex = month.getMonth();

    const byDay: Record<string, CalendarEntry[]> = {};
    for (const row of interviews) {
        const key = interviewDateKey(row.scheduled_at);
        if (key) (byDay[key] ??= []).push(row);
    }

    const blanks = new Date(year, monthIndex, 1).getDay();
    const days = Array.from({ length: new Date(year, monthIndex + 1, 0).getDate() }, (_, i) => dateKeyOf(new Date(year, monthIndex, i + 1)));
    const trailing = (7 - ((blanks + days.length) % 7)) % 7;

    return (
        <div className="@container p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-hj-text m-0 text-[20px] font-semibold tracking-[-0.03em]" aria-live="polite">
                    {month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                </h2>
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            onMonthChange(startOfMonth(new Date(`${today}T00:00:00`)));
                            onSelect(today);
                        }}
                        className={navButtonClass}
                    >
                        Today
                    </button>
                    <button
                        type="button"
                        onClick={() => onMonthChange(new Date(year, monthIndex - 1, 1))}
                        aria-label="Previous month"
                        className={navButtonClass}
                    >
                        ‹
                    </button>
                    <button
                        type="button"
                        onClick={() => onMonthChange(new Date(year, monthIndex + 1, 1))}
                        aria-label="Next month"
                        className={navButtonClass}
                    >
                        ›
                    </button>
                </div>
            </div>

            <div className="border-hj-border bg-hj-border grid grid-cols-7 gap-px border max-sm:-mx-4 max-sm:border-x-0">
                {WEEKDAYS.map((label) => (
                    <div key={label} className="bg-hj-elevated text-hj-muted py-2 text-center font-mono text-[11px] tracking-[0.06em] uppercase">
                        <span className="@max-[30rem]:hidden">{label}</span>
                        <span className="@min-[30rem]:hidden">{label[0]}</span>
                    </div>
                ))}

                {Array.from({ length: blanks }, (_, i) => (
                    <div key={`lead-${i}`} className="bg-hj-calendar-empty" />
                ))}

                {days.map((key, index) => {
                    const rows = byDay[key] ?? [];
                    const label = new Date(year, monthIndex, index + 1).toLocaleDateString(undefined, {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                    });

                    return (
                        <button
                            key={key}
                            type="button"
                            aria-pressed={key === selected}
                            aria-label={`${label}, ${rows.length || 'no'} interview${rows.length === 1 ? '' : 's'}`}
                            onClick={() => onSelect(key)}
                            className={cn(
                                'bg-hj-card hover:bg-hj-border-soft flex min-h-24 min-w-0 cursor-pointer flex-col items-start gap-1 p-1.5 text-left transition @max-[30rem]:min-h-14 @max-[30rem]:items-center @max-[30rem]:p-1',
                                key === selected && 'bg-hj-elevated ring-hj-text ring-2 ring-inset',
                            )}
                        >
                            <span className="flex w-full items-center justify-between @max-[30rem]:justify-center">
                                <span
                                    className={cn(
                                        'flex h-7 w-7 shrink-0 items-center justify-center font-mono text-[12px]',
                                        key === today ? 'bg-hj-brand text-hj-paper-ink' : rows.length ? 'text-hj-text' : 'text-hj-muted',
                                    )}
                                >
                                    {index + 1}
                                </span>
                                {rows.length > 2 && (
                                    <span className="text-hj-muted pr-1 font-sans text-[11px] tracking-normal normal-case @max-[30rem]:hidden">
                                        +{rows.length - 2}
                                    </span>
                                )}
                            </span>

                            {rows.length > 0 && (
                                <>
                                    <span className="flex gap-1 @min-[30rem]:hidden">
                                        {rows.slice(0, 3).map((row, i) => (
                                            <span key={i} className={cn('h-1.5 w-1.5 border-l-[6px]', stateChipClass[interviewState(row, now)])} />
                                        ))}
                                    </span>
                                    <span className="flex w-full flex-col gap-1 @max-[30rem]:hidden">
                                        {rows.slice(0, 2).map((row, i) => (
                                            <span
                                                key={row.id ?? i}
                                                className={cn(
                                                    'bg-hj-bg truncate border-l-2 px-1.5 py-0.5 font-sans text-[11px] tracking-normal normal-case',
                                                    stateChipClass[interviewState(row, now)],
                                                )}
                                            >
                                                <span className="@max-[48rem]:hidden">{interviewTime(row.scheduled_at)} </span>
                                                {row.candidate?.split(' ')[0]}
                                            </span>
                                        ))}
                                    </span>
                                </>
                            )}
                        </button>
                    );
                })}

                {Array.from({ length: trailing }, (_, i) => (
                    <div key={`trail-${i}`} className="bg-hj-calendar-empty" />
                ))}
            </div>
        </div>
    );
}
