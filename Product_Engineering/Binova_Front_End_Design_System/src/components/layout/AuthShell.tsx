import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';

export type AuthBrandCopy = { eyebrow: string; headline: string; lede: string };

/**
 * Shell for login / registration / password reset.
 * On large screens two columns: a dark brand panel on the left (gradient from black to orange),
 * the form on the right (with a faint orange glow at the top). On mobile only the form, with the logo on top.
 */
export function AuthShell({ brand, title, subtitle, children }: { brand: AuthBrandCopy; title: string; subtitle: ReactNode; children: ReactNode }) {
    return (
        <div className="min-h-svh bg-sb-bg font-sans text-sb-text">
            <div className="grid min-h-svh lg:grid-cols-2">
                <aside className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-center lg:p-[clamp(2.5rem,3vw,3.5rem)]">
                    <div
                        aria-hidden
                        className="absolute inset-0 bg-[linear-gradient(160deg,rgba(18,17,16,0.92)_0%,rgba(18,17,16,0.78)_55%,rgba(255,92,53,0.28)_100%)]"
                    />
                    <Link
                        to="/"
                        className="absolute top-[clamp(2.5rem,3vw,3.5rem)] left-[clamp(2.5rem,3vw,3.5rem)] z-10 m-0 font-display text-lg font-semibold tracking-tight text-sb-on-media xl:text-xl"
                    >
                        Binova
                    </Link>

                    <div className="relative z-10 w-full max-w-md">
                        <p className="m-0 font-mono text-[12px] leading-snug font-normal tracking-[0.06em] text-sb-on-media/70 uppercase">{brand.eyebrow}</p>
                        <h2 className="m-0 mt-3 font-display text-[clamp(1.65rem,2.6vw,2.25rem)] leading-[1.15] font-semibold tracking-[-0.03em] text-balance text-sb-on-media">
                            {brand.headline}
                        </h2>
                        <p className="m-0 mt-4 text-base leading-relaxed font-normal text-sb-on-media/75">{brand.lede}</p>
                    </div>
                </aside>

                <main className="relative flex flex-col justify-center px-[clamp(1rem,4vw,3rem)] py-[clamp(1.5rem,6svh,4rem)]">
                    <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_0%,rgba(255,92,53,0.1),transparent_55%)]" />
                    <ThemeToggle className="absolute top-4 right-4" />

                    <div className="relative mx-auto w-full max-w-sm md:max-w-md">
                        <div className="mb-[clamp(1.25rem,4svh,2.5rem)]">
                            <div className="mb-[clamp(1rem,3svh,1.5rem)] lg:hidden">
                                <Link to="/" className="inline-flex items-center gap-2.5 py-1">
                                    <BrandMark className="h-8 w-8" />
                                    <span className="font-display text-lg font-semibold tracking-tight text-sb-text">Binova</span>
                                </Link>
                            </div>
                            <h1 className="m-0 font-display text-[clamp(1.5rem,1.2vw+1.1rem,2.25rem)] leading-tight font-semibold tracking-[-0.03em] text-balance text-sb-text">
                                {title}
                            </h1>
                            <p className="m-0 mt-4 text-sm leading-relaxed text-pretty text-sb-muted md:text-base">{subtitle}</p>
                        </div>
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
