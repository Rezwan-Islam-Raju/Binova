import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import { SiteHeader, SITE_HEADER_OFFSET } from '@/components/common/site-header';
import { SiteFooter } from '@/components/common/site-footer';
import {
  landingContainer,
  landingLedeGap,
  landingRoot,
  landingSectionGap,
  landingTextBody,
  landingTextSmall,
  landingTitleGap,
  legalBodyProse,
  legalMiniNavPad,
  legalNavLabel,
  legalPageTitle,
  legalProse,
  legalRelatedRule,
  legalSurface,
  legalTocList,
} from '@/pages/landing/styles';
import { cn } from '@/lib/utils';

export type LegalSection = {
  id: string;
  label: string;
};

export type LegalDocKind = 'privacy' | 'terms';

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-hj-brand focus-visible:ring-offset-2 focus-visible:ring-offset-hj-card';

function useLegalMiniNav(sections: LegalSection[]) {
  const tocSentinelRef = useRef<HTMLDivElement>(null);
  const [showMini, setShowMini] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(
    sections[0]?.id ?? null,
  );
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const sentinel = tocSentinelRef.current;
    if (!sentinel || sections.length === 0) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setShowMini(
          !entry.isIntersecting && entry.boundingClientRect.bottom < 96,
        );
      },
      { threshold: 0 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sections.length]);

  useEffect(() => {
    if (sections.length === 0) return;

    const elements = sections
      .map((section) => document.getElementById(section.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (!elements.length) return;

    const visible = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id;
          if (entry.isIntersecting) {
            visible.set(id, entry.intersectionRatio);
          } else {
            visible.delete(id);
          }
        }
        if (visible.size === 0) return;
        let bestId = sections[0]?.id ?? null;
        let bestRatio = -1;
        for (const [id, ratio] of visible) {
          if (ratio >= bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        }
        setActiveId(bestId);
      },
      {
        rootMargin: '-8% 0px -60% 0px',
        threshold: [0, 0.1, 0.25, 0.5, 1],
      },
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [sections]);

  useEffect(() => {
    if (!showMini) setMenuOpen(false);
  }, [showMini]);

  const activeLabel =
    sections.find((section) => section.id === activeId)?.label ??
    sections[0]?.label ??
    'On this page';

  return {
    tocSentinelRef,
    showMini,
    activeId,
    activeLabel,
    menuOpen,
    setMenuOpen,
  };
}

function LegalMiniNav({
  sections,
  show,
  activeId,
  activeLabel,
  menuOpen,
  setMenuOpen,
}: {
  sections: LegalSection[];
  show: boolean;
  activeId: string | null;
  activeLabel: string;
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen, setMenuOpen]);

  if (!show || sections.length === 0) return null;

  return (
    <div
      ref={rootRef}
      className="fixed inset-x-0 top-14 z-30 border-b border-hj-border bg-hj-card/95 backdrop-blur-md print:hidden lg:hidden"
    >
      <div className={cn(landingContainer, legalMiniNavPad)}>
        <p
          className={cn(
            'm-0 min-w-0 flex-1 truncate font-mono text-[12px] tracking-[0.06em] text-hj-text uppercase',
          )}
        >
          <span className="text-hj-muted">On this page · </span>
          {activeLabel}
        </p>
        <div className="relative shrink-0">
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="legal-mini-nav-menu"
            onClick={() => setMenuOpen(!menuOpen)}
            className={cn(
              landingTextSmall,
              'inline-flex h-9 items-center gap-1.5 rounded-none border border-hj-text/20 px-3 font-mono text-[12px] tracking-[0.06em] text-hj-text uppercase transition hover:border-hj-text/40',
              focusRing,
            )}
          >
            Sections
            <svg
              viewBox="0 0 16 16"
              className={cn('size-3.5 transition', menuOpen && 'rotate-180')}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden
            >
              <path
                d="M4 6l4 4 4-4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          {menuOpen ? (
            <ol
              id="legal-mini-nav-menu"
              className="absolute right-0 z-40 mt-2 max-h-[min(70vh,24rem)] w-[min(calc(100vw-2rem),18rem)] list-none overflow-y-auto rounded-none border border-hj-border bg-hj-card p-2 shadow-lg"
            >
              {sections.map((section) => {
                const active = section.id === activeId;
                return (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      aria-current={active ? 'location' : undefined}
                      onClick={() => setMenuOpen(false)}
                      className={cn(
                        landingTextSmall,
                        'block rounded-none border-l-2 px-3 py-2 transition',
                        focusRing,
                        active
                          ? 'border-l-hj-brand font-medium text-hj-text'
                          : 'border-l-transparent text-hj-muted hover:bg-hj-elevated hover:text-hj-text',
                      )}
                    >
                      {section.label}
                    </a>
                  </li>
                );
              })}
            </ol>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function LegalDoc({
  doc,
  title,
  updated,
  updatedIso,
  sections = [],
  children,
}: {
  doc: LegalDocKind;
  title: string;
  updated: string;
  updatedIso: string;
  sections?: LegalSection[];
  children: ReactNode;
}) {
  const {
    tocSentinelRef,
    showMini,
    activeId,
    activeLabel,
    menuOpen,
    setMenuOpen,
  } = useLegalMiniNav(sections);

  return (
    <div className={cn(landingRoot, 'legal-doc')}>
      <a
        href="#main-content"
        className={cn(
          'sr-only focus:not-sr-only print:hidden',
          'focus:fixed focus:left-4 focus:top-4 focus:z-50',
          'focus:inline-flex focus:items-center focus:rounded-none',
          'focus:bg-hj-brand focus:px-4 focus:py-2.5',
          'focus:font-mono focus:text-[12px] focus:tracking-[0.06em] focus:text-hj-paper-ink focus:uppercase',
          'focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-hj-brand-soft focus:ring-offset-2 focus:ring-offset-hj-bg',
        )}
      >
        Skip to main content
      </a>

      <div className="print:hidden">
        <SiteHeader variant="solid" />
      </div>

      <LegalMiniNav
        sections={sections}
        show={showMini}
        activeId={activeId}
        activeLabel={activeLabel}
        menuOpen={menuOpen}
        setMenuOpen={setMenuOpen}
      />

      <main
        id="main-content"
        tabIndex={-1}
        className={cn(
          SITE_HEADER_OFFSET,
          legalSurface,
          'border-t border-hj-border outline-none print:border-0 print:bg-white print:pt-0',
        )}
      >
        <article
          aria-labelledby="legal-doc-title"
          className={cn(
            landingContainer,
            'py-section lg:grid lg:grid-cols-[14rem_minmax(0,38rem)] lg:justify-center lg:gap-x-16 xl:gap-x-24',
            'print:block print:max-w-none print:px-0 print:py-0',
          )}
        >
          <header className={cn(legalProse, 'lg:col-start-2 lg:row-start-1 print:max-w-none')}>
            <h1
              id="legal-doc-title"
              className={cn(legalPageTitle, 'print:mt-0')}
            >
              {title}
            </h1>
            <p
              className={cn(
                landingTextSmall,
                landingLedeGap,
                'm-0 text-hj-muted',
              )}
            >
              Last updated{' '}
              <time dateTime={updatedIso}>{updated}</time>.
            </p>
          </header>

          {sections.length > 0 ? (
            <nav
              aria-label="On this page"
              className={cn(
                landingSectionGap,
                legalProse,
                'lg:sticky lg:top-[calc(4rem+2rem)] lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:mt-0 lg:max-h-[calc(100svh-7rem)] lg:self-start lg:overflow-y-auto',
                'print:hidden',
              )}
            >
              <p className={legalNavLabel}>On this page</p>
              <ol className={legalTocList}>
                {sections.map((section) => {
                  const active = section.id === activeId;
                  return (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        aria-current={active ? 'location' : undefined}
                        className={cn(
                          landingTextSmall,
                          'block rounded-none py-2 text-hj-muted underline decoration-transparent decoration-2 underline-offset-4 transition hover:text-hj-text hover:decoration-hj-brand lg:border-l-2 lg:border-transparent lg:py-1.5 lg:pl-3',
                          active && 'lg:border-hj-brand lg:text-hj-text',
                          focusRing,
                        )}
                      >
                        {section.label}
                      </a>
                    </li>
                  );
                })}
              </ol>
              <div ref={tocSentinelRef} aria-hidden className="h-px w-full" />
            </nav>
          ) : null}

          <div
            className={cn(
              'legal-doc-body lg:col-start-2 lg:row-start-2 print:max-w-none',
              legalProse,
              landingSectionGap,
              landingTextBody,
              legalBodyProse,
            )}
          >
            {children}
          </div>

          <nav
            aria-label="Related legal documents"
            className={cn(
              landingSectionGap,
              legalProse,
              legalRelatedRule,
              'lg:col-start-2 lg:row-start-3 print:hidden',
            )}
          >
            <p className={legalNavLabel}>Related</p>
            <p
              className={cn(
                landingTextBody,
                landingTitleGap,
                'm-0 text-hj-text',
              )}
            >
              {doc === 'privacy' ? (
                <>
                  Also see our{' '}
                  <Link
                    href={route('terms')}
                    className={cn(
                      'rounded-none text-hj-text underline decoration-hj-brand decoration-2 underline-offset-4 hover:text-hj-text',
                      focusRing,
                    )}
                  >
                    Terms of Service
                  </Link>
                  .
                </>
              ) : (
                <>
                  Also see our{' '}
                  <Link
                    href={route('privacy')}
                    className={cn(
                      'rounded-none text-hj-text underline decoration-hj-brand decoration-2 underline-offset-4 hover:text-hj-text',
                      focusRing,
                    )}
                  >
                    Privacy Policy
                  </Link>
                  .
                </>
              )}
            </p>
          </nav>
        </article>
      </main>

      <div className="print:hidden">
        <SiteFooter />
      </div>
    </div>
  );
}
