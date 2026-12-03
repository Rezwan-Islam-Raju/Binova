import { Link, usePage } from '@inertiajs/react';
import { landingContainer, landingFooterPad, landingTextCaption } from '@/pages/landing/styles';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';

const PRODUCT = [
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Contact', href: '#contact' },
] as const;

const ACCOUNT_GUEST = [
  { label: 'Sign in', name: 'login' as const },
  { label: 'Start free trial', name: 'register' as const },
] as const;

const ACCOUNT_AUTHED = [
  { label: 'Open dashboard', name: 'dashboard' as const },
] as const;

const LEGAL = [
  { label: 'Privacy', name: 'privacy' as const },
  { label: 'Terms', name: 'terms' as const },
  {
    label: 'Support',
    href: 'mailto:support@hirejudge.com?subject=HireJudge%20support',
  },
] as const;

const link =
  'inline-block py-2 text-sm text-hj-on-ink-soft underline decoration-transparent decoration-2 underline-offset-4 transition hover:text-hj-on-ink hover:decoration-hj-brand';

const linkCurrent =
  'inline-block py-2 text-sm font-medium text-hj-on-ink underline decoration-hj-brand decoration-2 underline-offset-4';

const heading =
  'mb-1 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-on-ink-muted';

const paymentBadge =
  'inline-flex h-8 min-w-[3.25rem] items-center justify-center border border-hj-on-ink/10 bg-white px-2.5';

function VisaLogo() {
  return (
    <svg viewBox="0 0 48 16" className="h-3.5 w-auto" aria-hidden>
      <path
        fill="#1A1F71"
        d="M18.4 15.2 20.9.8h3.9l-2.5 14.4h-3.9Zm17.3-14.1c-.8-.3-2-.6-3.5-.6-3.9 0-6.6 2.1-6.6 5 0 2.2 2 3.4 3.5 4.1 1.6.8 2.1 1.2 2.1 1.9 0 1-.1 1.5-1.7 1.5-1.1 0-2.2-.2-3.3-.7l-.5-.2-.5 3c.9.4 2.5.7 4.2.7 4.1 0 6.8-2 6.8-5.2 0-1.7-1.1-3.1-3.4-4.2-1.4-.7-2.3-1.2-2.3-1.9 0-.6.7-1.3 2.2-1.3 1.2 0 2.1.3 2.8.5l.3.2.5-2.8Zm8.2-.3h-3c-.9 0-1.6.3-2 1.1l-5.7 13.3h4l.8-2.2h4.9c.1.6.5 2.2.5 2.2h3.5L43.9 1.1Zm-6 9.1 1.5-4.2.1-.3.9 4.5h-2.5ZM14.2 1.1 10.6 10l-.4-1.9C9.6 5.4 7.2 2.7 4.5 1.4l3.4 13.8h4.1L18.4 1.1h-4.2Z"
      />
      <path
        fill="#F9A72C"
        d="M7.4 1.1H1.1L1 1.4C6 2.6 9.3 5.5 10.6 9.1L9.2 2.2c-.2-.8-.9-1.1-1.8-1.1Z"
      />
    </svg>
  );
}

function MastercardLogo() {
  return (
    <svg viewBox="0 0 38 24" className="h-5 w-auto" aria-hidden>
      <circle cx="14" cy="12" r="8.5" fill="#EB001B" />
      <circle cx="24" cy="12" r="8.5" fill="#F79E1B" />
      <path
        fill="#FF5F00"
        d="M19 5.7a8.48 8.48 0 0 1 2.7 6.3A8.48 8.48 0 0 1 19 18.3 8.48 8.48 0 0 1 16.3 12 8.48 8.48 0 0 1 19 5.7Z"
      />
    </svg>
  );
}

function wordmark(text: string, color: string) {
  return function Wordmark() {
    return (
      <span className="font-sans text-[0.6875rem] font-bold leading-none tracking-tight" style={{ color }} aria-hidden>
        {text}
      </span>
    );
  };
}

const PAYMENTS = [
  { name: 'Visa', Logo: VisaLogo },
  { name: 'Mastercard', Logo: MastercardLogo },
  { name: 'American Express', Logo: wordmark('AMEX', '#006FCF') },
] as const;

function sectionHref(hash: string, isHome: boolean) {
  return isHome ? hash : `${route('home')}${hash}`;
}

function legalDocFromPath(path: string): 'privacy' | 'terms' | null {
  if (path === '/privacy') return 'privacy';
  if (path === '/terms') return 'terms';
  return null;
}

export function SiteFooter() {
  const page = usePage<SharedData>();
  const path = page.url.split('?')[0]?.split('#')[0] ?? '/';
  const isHome = path === '/' || path === '';
  const legalDoc = legalDocFromPath(path);
  const isAuthed = Boolean(page.props.auth.user);
  const accountLinks = isAuthed ? ACCOUNT_AUTHED : ACCOUNT_GUEST;
  const brandClass =
    'font-display text-2xl font-semibold tracking-[-0.03em] text-hj-on-ink no-underline sm:text-[1.75rem]';

  return (
    <footer className={cn('bg-hj-ink-surface font-sans text-hj-on-ink', landingFooterPad)}>
      <div
        className={cn(
          landingContainer,
          'grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12 xl:gap-16',
        )}
      >
        <div className="max-w-sm">
          {isHome ? (
            <a href="#top" className={brandClass}>
              HireJudge
            </a>
          ) : (
            <Link href={route('home')} className={brandClass}>
              HireJudge
            </Link>
          )}
          {legalDoc ? (
            <p className="mt-3 text-sm leading-relaxed text-hj-on-ink-muted">
              You’re viewing{' '}
              <span className="font-medium text-hj-on-ink">
                {legalDoc === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
              </span>
              . Product links below return to the homepage.
            </p>
          ) : (
            <p className="mt-3 max-w-[22rem] text-sm leading-relaxed text-hj-on-ink-muted">
              AI recruiting software for small teams. Score every applicant, shortlist the best,
              and hire from one place.
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-4 sm:gap-x-8">
          <div>
            <p className={heading}>Product</p>
            {!isHome ? (
              <p className={cn('mb-1 leading-snug text-hj-on-ink-muted', landingTextCaption)}>
                On the homepage
              </p>
            ) : null}
            <ul className="m-0 flex list-none flex-col p-0">
              {PRODUCT.map((item) => (
                <li key={item.href}>
                  <a href={sectionHref(item.href, isHome)} className={link}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className={heading}>Job seekers</p>
            <ul className="m-0 flex list-none flex-col p-0">
              <li>
                <Link href={route('careers.index')} className={link}>
                  Browse open jobs
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className={heading}>Account</p>
            <ul className="m-0 flex list-none flex-col p-0">
              {accountLinks.map((item) => (
                <li key={item.name}>
                  <Link href={route(item.name)} className={link}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className={heading}>Legal</p>
            <ul className="m-0 flex list-none flex-col p-0">
              {LEGAL.map((item) => {
                const isCurrent =
                  'name' in item && legalDoc !== null && item.name === legalDoc;
                return (
                  <li key={item.label}>
                    {'href' in item ? (
                      <a href={item.href} className={link}>
                        {item.label}
                      </a>
                    ) : (
                      <Link
                        href={route(item.name)}
                        aria-current={isCurrent ? 'page' : undefined}
                        className={isCurrent ? linkCurrent : link}
                      >
                        {item.label}
                        {isCurrent ? <span className="sr-only"> (current page)</span> : null}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>

      <div
        className={cn(
          landingContainer,
          'mt-12 flex flex-col gap-5 border-t border-hj-on-ink/15 pt-6 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-on-ink-muted sm:mt-14 lg:flex-row lg:items-center lg:justify-between',
        )}
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <span>Secure checkout by SSLCommerz</span>
          <ul
            aria-label="Accepted payment methods"
            className="m-0 flex list-none flex-wrap items-center gap-2 p-0"
          >
            {PAYMENTS.map(({ name, Logo }) => (
              <li key={name}>
                <span className={paymentBadge} title={name}>
                  <span className="sr-only">{name}</span>
                  <Logo />
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <p className="m-0">© {new Date().getFullYear()} HireJudge</p>
          {legalDoc ? (
            <Link
              href={route('home')}
              className="text-hj-on-ink underline decoration-hj-brand decoration-2 underline-offset-4"
            >
              Back to home
            </Link>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
