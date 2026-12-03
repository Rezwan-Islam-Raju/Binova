import { BrandLogo } from '@/components/brand-logo';
import { ApiError } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import {
    authBrandHeadline,
    authBrandIntro,
    authBrandLede,
    authBrandMark,
    authBrandPad,
    authFormPad,
    authFormWidth,
    authGrid,
    authIntroToForm,
    authMobileBrandGap,
    authPageLede,
    authPageTitle,
    authRoot,
    landingEyebrowOnMedia,
    landingTextTitle,
    landingTitleGap,
} from '@/pages/landing/styles';
import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

const BRAND_PHOTO = '/assets/image/landing/auth-panel.webp';
const BLANK_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

const focusLink =
    'rounded-none outline-none focus-visible:ring-2 focus-visible:ring-hj-brand focus-visible:ring-offset-2 focus-visible:ring-offset-hj-bg';

export type AuthBrandCopy = {
    eyebrow: string;
    headline: string;
    lede: string;
};

export function AuthShell({ brand, title, subtitle, children }: { brand: AuthBrandCopy; title: string; subtitle: ReactNode; children: ReactNode }) {
    return (
        <div className={authRoot}>
            <div className={authGrid}>
                <aside className={authBrandPad}>
                    <div className="absolute inset-0">
                        <picture>
                            <source media="(min-width: 1024px)" srcSet={BRAND_PHOTO} />
                            <img
                                src={BLANK_PIXEL}
                                alt=""
                                width={1600}
                                height={1067}
                                decoding="async"
                                className="size-full object-cover object-center brightness-[0.55] saturate-[0.8]"
                            />
                        </picture>
                        <div
                            className="absolute inset-0 bg-[linear-gradient(160deg,rgba(18,17,16,0.92)_0%,rgba(18,17,16,0.78)_55%,rgba(255,92,53,0.28)_100%)]"
                            aria-hidden
                        />
                    </div>

                    <Link href={route('home')} className={cn(authBrandMark, focusLink, 'focus-visible:ring-offset-transparent')}>
                        HireJudge
                    </Link>

                    <div className={authBrandIntro}>
                        <p className={landingEyebrowOnMedia}>{brand.eyebrow}</p>
                        <h2 className={cn(authBrandHeadline, landingTitleGap)}>{brand.headline}</h2>
                        <p className={cn(authBrandLede, 'mt-4')}>{brand.lede}</p>
                    </div>
                </aside>

                <main className={authFormPad}>
                    <div
                        aria-hidden
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_0%,rgba(255,92,53,0.1),transparent_55%)]"
                    />

                    <div className={authFormWidth}>
                        <div className={authIntroToForm}>
                            <div className={cn('lg:hidden', authMobileBrandGap)}>
                                <Link href={route('home')} className={cn('inline-flex items-center gap-2.5 py-1', focusLink)}>
                                    <BrandLogo className="h-8 w-auto" />
                                    <span className={cn(landingTextTitle, 'font-display text-hj-text font-semibold tracking-tight')}>HireJudge</span>
                                </Link>
                            </div>

                            <h1 className={authPageTitle}>{title}</h1>
                            <p className={authPageLede}>{subtitle}</p>
                        </div>

                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}

export function authErrorMessage(err: unknown) {
    if (err instanceof ApiError && err.status === 429) return 'Too many tries. Please wait a minute and try again.';
    return err instanceof ApiError ? err.message : 'Something went wrong. Please try again.';
}

export function AuthFormError({ message }: { message: string | null }) {
    return message ? (
        <p role="alert" className="border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft m-0 border px-3.5 py-2.5 text-[14px]">
            {message}
        </p>
    ) : null;
}
