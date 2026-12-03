import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { useTheme } from '@/config/ThemeContext';
import { landingContainer } from '@/pages/landing/styles';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';

const NAV = [
  { label: 'How it works', href: '#how-it-works', id: 'how-it-works' },
  { label: 'Features', href: '#features', id: 'features' },
  { label: 'Pricing', href: '#pricing', id: 'pricing' },
  { label: 'FAQ', href: '#faq', id: 'faq' },
  { label: 'Contact', href: '#contact', id: 'contact' },
] as const;

const SECTION_IDS = NAV.map((item) => item.id);

const SITE_HEADER_H = 'h-14 lg:h-16';
export const SITE_HEADER_OFFSET = 'pt-14 lg:pt-16';
export const SITE_SCROLL_MT =
  'scroll-mt-[calc(3.5rem+0.75rem)] lg:scroll-mt-[calc(4rem+0.75rem)]';

const focusRingOverlay =
  'outline-none focus-visible:ring-2 focus-visible:ring-hj-on-ink focus-visible:ring-offset-2 focus-visible:ring-offset-transparent';
const focusRingSolid =
  'outline-none focus-visible:ring-2 focus-visible:ring-hj-brand focus-visible:ring-offset-2 focus-visible:ring-offset-hj-bg';

function sectionHref(hash: string, isHome: boolean) {
  return isHome ? hash : `${route('home')}${hash}`;
}

function ThemeToggle({ solid }: { solid: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-none border border-transparent text-inherit opacity-80 transition hover:opacity-100',
        solid ? 'hover:border-hj-text/20' : 'hover:border-hj-on-ink/30',
        solid ? focusRingSolid : focusRingOverlay,
      )}
    >
      {isDark ? (
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
          <path d="M21 14.5A8.5 8.5 0 0 1 9.5 3 7 7 0 1 0 21 14.5z" />
        </svg>
      )}
    </button>
  );
}

function useActiveSection(enabled: boolean) {
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      setActiveId(null);
      return;
    }

    const elements = SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    if (!elements.length) return;

    const visible = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.set(entry.target.id, entry.intersectionRatio);
          else visible.delete(entry.target.id);
        }

        if (!visible.size) {
          if (window.scrollY < 100) setActiveId(null);
          return;
        }

        let next: string | null = null;
        let best = Number.POSITIVE_INFINITY;
        for (const id of SECTION_IDS) {
          if (!visible.has(id)) continue;
          const top = document.getElementById(id)?.getBoundingClientRect().top ?? best;
          if (top < best) {
            best = top;
            next = id;
          }
        }
        setActiveId(next);
      },
      { rootMargin: '-18% 0px -55% 0px', threshold: [0, 0.15, 0.4] },
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [enabled]);

  return activeId;
}

function useIsHomePage() {
  const { url } = usePage();
  const path = url.split('?')[0]?.split('#')[0] ?? '/';
  return path === '/' || path === '';
}

export function SiteHeader({
  variant = 'overlay',
}: {
  variant?: 'overlay' | 'solid';
}) {
  const [scrolled, setScrolled] = useState(variant === 'solid');
  const [open, setOpen] = useState(false);
  const isHome = useIsHomePage();
  const activeId = useActiveSection(isHome);
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const solid = variant === 'solid' || scrolled || open;
  const brandHref = isHome ? '#top' : route('home');
  const BrandTag = isHome ? 'a' : Link;
  const focusRing = solid ? focusRingSolid : focusRingOverlay;
  const { auth } = usePage<SharedData>().props;
  const isAuthed = Boolean(auth.user);

  useEffect(() => {
    if (variant === 'solid') return;
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [variant]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const close = () => {
      if (mq.matches) setOpen(false);
    };
    mq.addEventListener('change', close);
    return () => mq.removeEventListener('change', close);
  }, []);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 border-b transition-[background,border-color,box-shadow,color,backdrop-filter] duration-300',
        SITE_HEADER_H,
        solid
          ? cn(
              'border-hj-border/80 bg-hj-bg/95 text-hj-text shadow-sm backdrop-blur-md',
              'dark:border-hj-on-ink/10 dark:shadow-[0_8px_24px_color-mix(in_srgb,black_35%,transparent)]',
            )
          : 'border-hj-on-ink/15 bg-transparent text-hj-on-ink',
      )}
    >
      <div className={cn(landingContainer, 'flex h-full items-center gap-3 sm:gap-4')}>
        <BrandTag
          href={brandHref}
          className={cn(
            'shrink-0 rounded-none font-display text-xl font-semibold tracking-tight text-inherit lg:text-[1.35rem]',
            focusRing,
          )}
        >
          HireJudge
        </BrandTag>

        <nav
          className="ml-2 hidden items-center gap-5 lg:ml-6 lg:flex xl:gap-7"
          aria-label="Site"
        >
          {NAV.map((item) => {
            const active = activeId === item.id;
            return (
              <a
                key={item.id}
                href={sectionHref(item.href, isHome)}
                className={cn(
                  'relative rounded-none py-2.5 font-mono text-[12px] uppercase tracking-[0.06em] text-inherit opacity-80 transition hover:opacity-100',
                  focusRing,
                  active && 'opacity-100',
                  active &&
                    "after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:content-['']",
                  active && (solid ? 'after:bg-hj-brand' : 'after:bg-hj-brand-soft'),
                )}
                aria-current={active ? 'true' : undefined}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <ThemeToggle solid={solid} />

          {isAuthed ? (
            <>
              <button
                type="button"
                onClick={() => router.post(route('logout'))}
                className={cn(
                  'hidden rounded-none px-2 py-2.5 font-mono text-[12px] uppercase tracking-[0.06em] text-inherit underline decoration-hj-brand decoration-2 underline-offset-4 transition hover:opacity-100 lg:inline-block',
                  focusRing,
                )}
              >
                Sign out
              </button>
              <Link
                href={route('dashboard')}
                className={cn(
                  'hidden h-9 items-center rounded-none bg-hj-brand px-3.5 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-paper-ink transition hover:bg-hj-brand-hover lg:inline-flex',
                  focusRingSolid,
                )}
              >
                Open dashboard
              </Link>
            </>
          ) : (
            <>
              <Link
                href={route('login')}
                className={cn(
                  'hidden rounded-none px-2 py-2.5 font-mono text-[12px] uppercase tracking-[0.06em] text-inherit underline decoration-hj-brand decoration-2 underline-offset-4 transition hover:opacity-100 lg:inline-block',
                  focusRing,
                )}
              >
                Sign in
              </Link>
              <Link
                href={route('register')}
                className={cn(
                  'hidden h-9 items-center rounded-none bg-hj-brand px-3.5 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-paper-ink transition hover:bg-hj-brand-hover lg:inline-flex',
                  focusRingSolid,
                )}
              >
                Start Now
              </Link>
            </>
          )}

          <button
            type="button"
            className={cn(
              'inline-flex size-10 items-center justify-center rounded-none border border-transparent text-inherit transition hover:border-current/30 lg:hidden',
              focusRing,
            )}
            aria-expanded={open}
            aria-controls="site-mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="relative block size-4" aria-hidden>
              <span
                className={cn(
                  'absolute left-0 block h-0.5 w-4 bg-current transition',
                  open ? 'top-1/2 -translate-y-1/2 rotate-45' : 'top-0.5',
                )}
              />
              <span
                className={cn(
                  'absolute left-0 top-1/2 block h-0.5 w-4 -translate-y-1/2 bg-current transition',
                  open && 'opacity-0',
                )}
              />
              <span
                className={cn(
                  'absolute left-0 block h-0.5 w-4 bg-current transition',
                  open ? 'top-1/2 -translate-y-1/2 -rotate-45' : 'bottom-0.5',
                )}
              />
            </span>
          </button>
        </div>
      </div>

      <div
        id="site-mobile-nav"
        hidden={!open}
        className="max-h-[calc(100svh-3.5rem)] overflow-y-auto border-t border-hj-border bg-hj-bg text-hj-text lg:hidden dark:border-white/10"
      >
        <div className={cn(landingContainer, 'flex flex-col gap-6 py-5 pb-8')}>
          <nav className="flex flex-col" aria-label="Site mobile">
            {NAV.map((item) => (
              <a
                key={item.id}
                href={sectionHref(item.href, isHome)}
                className={cn(
                  'border-b border-hj-border/70 py-3.5 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-text dark:border-white/10',
                  focusRingSolid,
                  activeId === item.id && 'border-l-2 border-l-hj-brand pl-3',
                )}
                aria-current={activeId === item.id ? 'true' : undefined}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center justify-between gap-4 border border-hj-border bg-hj-elevated px-4 py-3 dark:border-white/10">
            <div>
              <p className="m-0 font-mono text-[11px] uppercase tracking-[0.06em] text-hj-muted">
                Appearance
              </p>
              <p className="m-0 mt-0.5 text-sm font-medium text-hj-text">
                {isDark ? 'Dark mode' : 'Light mode'}
              </p>
            </div>
            <ThemeToggle solid />
          </div>

          <div className="grid gap-2.5">
            {isAuthed ? (
              <>
                <Link
                  href={route('dashboard')}
                  className={cn(
                    'inline-flex h-11 items-center justify-center rounded-none bg-hj-brand font-mono text-[12px] uppercase tracking-[0.06em] text-hj-paper-ink hover:bg-hj-brand-hover',
                    focusRingSolid,
                  )}
                  onClick={() => setOpen(false)}
                >
                  Open dashboard
                </Link>
                <button
                  type="button"
                  className={cn(
                    'inline-flex h-11 items-center justify-center rounded-none border border-hj-text/20 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-text hover:border-hj-text/40',
                    focusRingSolid,
                  )}
                  onClick={() => {
                    setOpen(false);
                    router.post(route('logout'));
                  }}
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href={route('register')}
                  className={cn(
                    'inline-flex h-11 items-center justify-center rounded-none bg-hj-brand font-mono text-[12px] uppercase tracking-[0.06em] text-hj-paper-ink hover:bg-hj-brand-hover',
                    focusRingSolid,
                  )}
                  onClick={() => setOpen(false)}
                >
                  Start Now
                </Link>
                <Link
                  href={route('login')}
                  className={cn(
                    'inline-flex h-11 items-center justify-center rounded-none border border-hj-text/20 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-text hover:border-hj-text/40',
                    focusRingSolid,
                  )}
                  onClick={() => setOpen(false)}
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
