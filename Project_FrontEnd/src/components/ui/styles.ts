/**
 * Core classes of the Binova design system.
 * Use these directly in pages; do not create your own button/input styles.
 */

/* ---------- Buttons ---------- */
export const primaryButtonClass = [
    'inline-flex items-center justify-center gap-2',
    'h-11 rounded-none bg-sb-brand px-5',
    'font-mono text-[12px] font-normal uppercase tracking-[0.06em]',
    'text-sb-paper-ink transition hover:bg-sb-brand-hover',
    'outline-none focus-visible:ring-2 focus-visible:ring-sb-brand-soft focus-visible:ring-offset-2 focus-visible:ring-offset-sb-bg',
    'disabled:cursor-not-allowed disabled:opacity-60',
].join(' ');

/** Primary form submit button: full width, 44px on mobile, 48px on larger screens */
export const submitButtonClass = [primaryButtonClass, 'flex w-full sm:h-12'].join(' ');

export const secondaryButtonClass =
    'inline-flex h-11 items-center justify-center gap-2 rounded-none border border-sb-text/20 px-5 font-mono text-[12px] uppercase tracking-[0.06em] text-sb-text transition hover:border-sb-text/40 outline-none focus-visible:ring-2 focus-visible:ring-sb-brand disabled:cursor-not-allowed disabled:opacity-60';

export const dangerButtonClass =
    'inline-flex h-11 items-center justify-center gap-2 rounded-none bg-sb-danger px-5 font-mono text-[12px] uppercase tracking-[0.06em] text-sb-paper-ink transition hover:bg-sb-danger-hover outline-none focus-visible:ring-2 focus-visible:ring-sb-danger-soft disabled:cursor-not-allowed disabled:opacity-60';

/** Icon button (⋮ menu, sidebar collapse) */
export const iconButtonClass =
    'flex size-9 items-center justify-center rounded-none border border-sb-text/20 text-sb-muted transition hover:border-sb-text/40 hover:text-sb-text disabled:opacity-60 pointer-coarse:size-11';

/** Text-like link: orange underline */
export const inlineLinkClass =
    'rounded-none py-2 font-mono text-[12px] uppercase tracking-[0.06em] text-sb-text underline decoration-sb-brand decoration-2 underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-sb-brand focus-visible:ring-offset-2 focus-visible:ring-offset-sb-bg';

/* ---------- Inputs ---------- */
export const fieldClass =
    'h-11 w-full min-w-0 rounded-none border border-sb-border-strong bg-sb-input px-3.5 text-base text-sb-text outline-none transition placeholder:text-sb-muted-3 focus:border-sb-brand aria-[invalid=true]:border-sb-danger-soft disabled:opacity-60';

/** Large login/register input: soft orange ring on focus */
export const authFieldClass =
    'h-11 sm:h-12 w-full rounded-none border border-sb-border-strong bg-sb-input px-3.5 text-base text-sb-text outline-none transition placeholder:text-sb-muted-3 focus:border-sb-brand focus:ring-2 focus:ring-sb-brand/20';

export const textareaClass =
    'w-full resize-y rounded-none border border-sb-border-strong bg-sb-input px-3.5 py-3 text-base leading-relaxed text-sb-text outline-none transition placeholder:text-sb-muted-3 focus:border-sb-brand aria-[invalid=true]:border-sb-danger-soft';

export const fieldLabelClass = 'mb-1.5 block font-mono text-[12px] font-normal uppercase tracking-[0.06em] text-sb-muted';
export const choiceTextClass = 'font-sans text-[14px] font-normal normal-case tracking-normal text-sb-text';
export const fieldHintClass = 'm-0 mt-1.5 text-[13px] leading-snug text-sb-muted';
export const fieldErrorClass = 'm-0 mt-1.5 text-[13px] leading-snug text-sb-danger-soft';

/* ---------- Cards and text ---------- */
export const cardClass = 'border border-sb-border bg-sb-card';
export const cardHeadingClass = 'm-0 font-display text-[20px] font-semibold tracking-[-0.03em] text-sb-text';
export const cardSubClass = 'm-0 mt-0.5 text-[13px] text-sb-muted';
/** Small caption / table header / KPI label */
export const eyebrowClass = 'm-0 font-mono text-[11px] uppercase tracking-[0.06em] text-sb-muted';

/* ---------- Notices ---------- */
export const alertErrorClass = 'm-0 border border-sb-danger-border bg-sb-danger-bg px-3.5 py-2.5 text-[14px] text-sb-danger-soft';
export const alertSuccessClass = 'm-0 border border-sb-success-border bg-sb-success-bg px-3.5 py-2.5 text-[14px] text-sb-success';
export const alertBrandClass = 'm-0 border border-sb-brand-border bg-sb-brand-bg px-4 py-4 text-[14px] text-sb-text';
