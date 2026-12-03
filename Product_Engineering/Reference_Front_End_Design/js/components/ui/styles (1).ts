export const submitButtonClass = [
    'flex w-full items-center justify-center',
    'h-11 sm:h-12',
    'rounded-none bg-hj-brand px-5',
    'font-mono text-[12px] font-normal uppercase tracking-[0.06em]',
    'text-hj-paper-ink transition hover:bg-hj-brand-hover',
    'outline-none focus-visible:ring-2 focus-visible:ring-hj-brand-soft focus-visible:ring-offset-2 focus-visible:ring-offset-hj-bg',
    'disabled:cursor-not-allowed disabled:opacity-60',
].join(' ');

export const secondaryButtonClass =
    'inline-flex h-11 items-center justify-center rounded-none border border-hj-text/20 px-5 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-text transition hover:border-hj-text/40 outline-none focus-visible:ring-2 focus-visible:ring-hj-brand disabled:cursor-not-allowed disabled:opacity-60';

export const inlineLinkClass =
    'rounded-none py-2 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-text underline decoration-hj-brand decoration-2 underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-hj-brand focus-visible:ring-offset-2 focus-visible:ring-offset-hj-bg';

export const fieldClass =
    'h-11 w-full min-w-0 rounded-none border border-hj-border-strong bg-hj-input px-3.5 text-base text-hj-text outline-none transition placeholder:text-hj-muted-3 focus:border-hj-brand aria-[invalid=true]:border-hj-danger-soft';

export const textareaClass =
    'w-full resize-y rounded-none border border-hj-border-strong bg-hj-input px-3.5 py-3 text-base leading-relaxed text-hj-text outline-none transition placeholder:text-hj-muted-3 focus:border-hj-brand aria-[invalid=true]:border-hj-danger-soft';

export const fieldLabelClass =
    'mb-1.5 block font-mono text-[12px] font-normal uppercase tracking-[0.06em] text-hj-muted';

export const fieldHintClass = 'm-0 mt-1.5 text-[13px] leading-snug text-hj-muted';

export const fieldErrorClass = 'm-0 mt-1.5 text-[13px] leading-snug text-hj-danger-soft';
