import { Link } from '@inertiajs/react';
import { ReactNode } from 'react';
import { IconLogo } from '@/components/icons';

export type PublicShellBrand = {
  name: string;
  logoUrl?: string | null;
  href?: string;
};

const shellWidth = 'mx-auto w-full max-w-7xl px-4 sm:px-5 lg:px-6';

export function PublicShell({
  children,
  brand,
  hideNav = false,
  hideFooter = false,
}: {
  children: ReactNode;
  brand?: PublicShellBrand | null;
  hideNav?: boolean;
  hideFooter?: boolean;
}) {
  const brandHref = brand?.href;
  const BrandInner = (
    <>
      {brand?.logoUrl ? (
        <img
          src={brand.logoUrl}
          alt=""
          className="h-9 w-9 object-cover"
        />
      ) : brand ? (
        <span className="flex h-9 w-9 items-center justify-center bg-hj-text font-display text-[14px] font-semibold text-hj-bg">
          {(brand.name || '?').slice(0, 1).toUpperCase()}
        </span>
      ) : (
        <span className="flex h-9 w-9 items-center justify-center bg-hj-text text-hj-bg">
          <IconLogo className="h-5 w-5" />
        </span>
      )}
      <span className="truncate font-display text-[17px] font-semibold tracking-tight text-hj-text">
        {brand?.name || 'HireJudge'}
      </span>
    </>
  );

  return (
    <div className="relative min-h-screen bg-hj-bg text-hj-text">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 10% -10%, rgba(255,92,53,0.12), transparent 55%), radial-gradient(ellipse 50% 40% at 90% 0%, rgba(18,17,16,0.06), transparent 50%)',
        }}
      />

      <header className="relative z-10 border-b border-hj-border bg-hj-card/80 backdrop-blur">
        <div className={`${shellWidth} flex h-16 items-center justify-between`}>
          {brandHref ? (
            <Link
              href={brandHref}
              className="flex min-w-0 items-center gap-2.5"
            >
              {BrandInner}
            </Link>
          ) : brand ? (
            <div className="flex min-w-0 items-center gap-2.5">{BrandInner}</div>
          ) : (
            <Link
              href={route('careers.index')}
              className="flex items-center gap-2.5"
            >
              {BrandInner}
            </Link>
          )}

          {!hideNav && (
            <nav className="flex items-center gap-2 sm:gap-3">
              <Link
                href={route('careers.index')}
                className="hidden h-10 items-center rounded-none border border-hj-text/20 px-3 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-text transition hover:border-hj-text/40 sm:inline-flex"
              >
                Find jobs
              </Link>
              <Link
                href={route('home')}
                className="flex h-10 items-center rounded-none bg-hj-brand px-4 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-paper-ink transition hover:bg-hj-brand-hover"
              >
                Home
              </Link>
            </nav>
          )}
        </div>
      </header>

      <main className={`relative z-10 ${shellWidth} py-8 sm:py-10`}>
        {children}
      </main>

      {!hideFooter && (
        <footer className="relative z-10 border-t border-hj-border bg-hj-card/70">
          <div
            className={`${shellWidth} flex flex-wrap items-center justify-between gap-3 py-6 font-mono text-[11px] uppercase tracking-[0.06em] text-hj-muted`}
          >
            <p>HireJudge job board</p>
            <Link
              href={route('home')}
              className="text-hj-text underline decoration-hj-brand decoration-2 underline-offset-4"
            >
              Back to HireJudge
            </Link>
          </div>
        </footer>
      )}
    </div>
  );
}
