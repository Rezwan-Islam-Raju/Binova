import { inlineLinkClass } from '@/components/ui/styles';

export const landingRoot = 'landing-page min-h-screen bg-hj-bg font-sans text-hj-text';

export const landingContainer =
    'mx-auto w-full max-w-[clamp(80rem,40rem+33.333vw,90rem)] px-[clamp(1rem,4vw,2rem)]';

export const landingTitleGap = 'mt-3';

export const landingLedeGap = 'mt-4';

const landingControlGap = 'mt-6 sm:mt-8';

export const landingSectionGap = 'mt-10 sm:mt-12 lg:mt-14';

export const landingTextCaption = 'text-xs';
export const landingTextSmall = 'text-sm';
export const landingTextBody = 'text-base';
export const landingTextTitle = 'text-lg';

export const landingEyebrowOnMedia =
    'm-0 font-mono text-[12px] font-normal uppercase leading-snug tracking-[0.06em] text-hj-on-media/70';

export const legalPageTitle =
    'm-0 font-display text-[clamp(2rem,2.5vw+1.25rem,3rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-balance text-hj-text';

export const legalSurface = 'bg-hj-card';

export const legalProse = 'w-full max-w-[38rem]';

export const legalNavLabel =
    'm-0 font-mono text-[12px] font-medium tracking-[0.06em] text-hj-muted uppercase';

export const legalTocList =
    'm-0 mt-2 grid list-none gap-x-6 p-0 sm:grid-cols-2 lg:mt-3 lg:grid-cols-1';

export const legalRelatedRule = 'border-t border-hj-border pt-8 sm:pt-10';

export const legalMiniNavPad = 'flex items-center gap-3 py-2.5';

export const legalBodyProse = [
    'leading-[1.7] text-hj-text lg:text-[1.0625rem]',
    '[&_p]:m-0 [&_p+_p]:mt-4',
    '[&_h2]:mt-10 [&_h2]:mb-0 [&_h2]:scroll-mt-[calc(3.5rem+3rem)] [&_h2]:border-t [&_h2]:border-hj-border [&_h2]:pt-8',
    '[&_h2]:font-display [&_h2]:text-[clamp(1.25rem,0.8vw+1rem,1.5rem)] [&_h2]:font-semibold [&_h2]:leading-tight [&_h2]:tracking-[-0.03em] [&_h2]:text-balance [&_h2]:text-hj-text',
    'sm:[&_h2]:mt-12 sm:[&_h2]:pt-10 lg:[&_h2]:mt-14 lg:[&_h2]:scroll-mt-[calc(4rem+2rem)]',
    '[&>h2:first-child]:mt-0 [&>h2:first-child]:border-t-0 [&>h2:first-child]:pt-0',
    '[&_h2:target]:text-hj-text',
    '[&_h2+p]:mt-4 [&_h2+ul]:mt-4 [&_h2+ol]:mt-4 [&_h2+h3]:mt-6',
    '[&_h3]:mt-6 [&_h3]:mb-0 [&_h3]:scroll-mt-[calc(3.5rem+3rem)] [&_h3]:font-display [&_h3]:text-[1.0625rem] [&_h3]:font-semibold [&_h3]:tracking-[-0.03em] [&_h3]:text-hj-text',
    'lg:[&_h3]:scroll-mt-[calc(4rem+2rem)]',
    '[&_h3:target]:text-hj-text',
    '[&_h3+p]:mt-3 [&_h3+ul]:mt-3 [&_h3+ol]:mt-3',
    '[&_strong]:font-semibold [&_strong]:text-hj-text',
    '[&_a]:rounded-none [&_a]:text-hj-text [&_a]:underline [&_a]:decoration-hj-brand [&_a]:decoration-2 [&_a]:underline-offset-4 hover:[&_a]:text-hj-text',
    '[&_a]:outline-none [&_a]:focus-visible:ring-2 [&_a]:focus-visible:ring-hj-brand [&_a]:focus-visible:ring-offset-2 [&_a]:focus-visible:ring-offset-hj-card',
    '[&_h2>a]:font-semibold [&_h2>a]:text-inherit [&_h2>a]:no-underline hover:[&_h2>a]:text-inherit hover:[&_h2>a]:underline hover:[&_h2>a]:decoration-hj-brand',
    '[&_h3>a]:font-semibold [&_h3>a]:text-inherit [&_h3>a]:no-underline hover:[&_h3>a]:text-inherit hover:[&_h3>a]:underline hover:[&_h3>a]:decoration-hj-brand',
    '[&_ul]:my-0 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5',
    '[&_ol]:my-0 [&_ol]:mt-3 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-5',
    '[&_ul+p]:mt-4 [&_ol+p]:mt-4 [&_p+ul]:mt-3 [&_p+ol]:mt-3',
    '[&_li]:leading-normal',
].join(' ');

const landingLedeOnMedia =
    `m-0 ${landingTextBody} font-normal leading-relaxed text-hj-on-media/75`;

export const landingCtaHeight = 'h-11 sm:h-12';

export const landingCtaPrimary =
    `inline-flex items-center justify-center rounded-none bg-hj-brand px-5 py-2.5 font-mono text-[12px] font-normal uppercase tracking-[0.06em] text-hj-paper-ink transition hover:bg-hj-brand-hover outline-none focus-visible:ring-1 focus-visible:ring-hj-brand`;

export const landingRevealBase =
    'opacity-0 translate-y-4 transition-[opacity,transform] duration-700 ease-out motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none';

export const landingRevealVisible = 'opacity-100 translate-y-0';

export const landingFooterPad = 'py-12 sm:py-14 lg:py-16';

export const authRoot = 'landing-page min-h-svh bg-hj-bg font-sans text-hj-text';

export const authGrid = 'grid min-h-svh lg:grid-cols-2';

export const authBrandPad =
    'relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-center lg:p-[clamp(2.5rem,3vw,3.5rem)]';

export const authBrandIntro = 'relative z-10 w-full max-w-md';

export const authBrandMark =
    `absolute left-[clamp(2.5rem,3vw,3.5rem)] top-[clamp(2.5rem,3vw,3.5rem)] z-10 m-0 font-display ${landingTextTitle} font-semibold tracking-tight text-hj-on-media xl:text-xl`;

export const authBrandHeadline =
    'm-0 font-display text-[clamp(1.65rem,2.6vw,2.25rem)] font-semibold leading-[1.15] tracking-[-0.03em] text-balance text-hj-on-media';

export const authBrandLede = landingLedeOnMedia;

export const authFormPad =
    'relative flex flex-col justify-center px-[clamp(1rem,4vw,3rem)] py-[clamp(1.5rem,6svh,4rem)]';

export const authFormWidth = 'relative mx-auto w-full max-w-sm md:max-w-md';

export const authMobileBrandGap = 'mb-[clamp(1rem,3svh,1.5rem)]';

export const authPageTitle =
    'm-0 font-display text-[clamp(1.5rem,1.2vw+1.1rem,2.25rem)] font-semibold leading-tight tracking-[-0.03em] text-balance text-hj-text';

export const authPageLede =
    `m-0 ${landingLedeGap} ${landingTextSmall} leading-relaxed text-pretty text-hj-muted md:text-base`;

export const authIntroToForm = 'mb-[clamp(1.25rem,4svh,2.5rem)]';

export const authFormStack = 'flex flex-col gap-4';

export const authLabel = 'mb-1.5 block font-mono text-[12px] font-normal uppercase tracking-[0.06em] text-hj-muted';

export const authField = [
    landingCtaHeight,
    'w-full rounded-none border border-hj-border-strong bg-hj-input px-3.5',
    'text-base',
    'text-hj-text outline-none transition placeholder:text-hj-muted-3',
    'focus:border-hj-brand focus:ring-2 focus:ring-hj-brand/20',
].join(' ');

export const authFlash =
    `mb-5 rounded-none border border-hj-success-border bg-hj-success-bg px-3.5 py-2.5 ${landingTextSmall} text-hj-success`;

export const authFieldHint = `m-0 mt-1.5 ${landingTextSmall} text-hj-muted`;

export const authInlineLink = inlineLinkClass;

export const authSwitchGap = `${landingControlGap} text-center ${landingTextSmall} text-hj-muted`;

export const authOtpRow = 'flex max-w-[23rem] gap-2 sm:gap-2.5';

export const authOtpCell = [
    'aspect-square w-full min-w-0 rounded-none border border-hj-border-strong bg-hj-input',
    'text-center font-mono text-[clamp(1.125rem,1vw+0.9rem,1.5rem)] font-medium text-hj-text outline-none transition',
    'focus:border-hj-brand focus:ring-2 focus:ring-hj-brand/20',
].join(' ');

export const authOtpLabel =
    'mb-2.5 block font-mono text-[12px] font-normal uppercase tracking-[0.06em] text-hj-muted';

export const authSwitchSecondary =
    `mt-3 text-center ${landingTextSmall} text-hj-muted`;
