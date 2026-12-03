import { SiteFooter } from '@/components/common/site-footer';
import { SiteHeader } from '@/components/common/site-header';
import { LandingAutopilot } from '@/components/landing/landing-autopilot';
import { LandingContact } from '@/components/landing/landing-contact';
import { LandingFaq } from '@/components/landing/landing-faq';
import { LandingFeatures } from '@/components/landing/landing-features';
import { LandingFinalCta } from '@/components/landing/landing-final-cta';
import { LandingHero } from '@/components/landing/landing-hero';
import { LandingPricing } from '@/components/landing/landing-pricing';
import { LandingProblem } from '@/components/landing/landing-problem';
import { LandingSolution } from '@/components/landing/landing-solution';
import { LandingStats } from '@/components/landing/landing-stats';
import { LandingStickyCta } from '@/components/landing/landing-sticky-cta';
import { LandingTour } from '@/components/landing/landing-tour';
import { landingRoot } from '@/pages/landing/styles';

export function LandingPage() {
    return (
        <div className={landingRoot}>
            <SiteHeader variant="overlay" />
            <main>
                <LandingHero />
                <LandingStats />
                <LandingProblem />
                <LandingSolution />
                <LandingTour />
                <LandingFeatures />
                <LandingAutopilot />
                <LandingPricing />
                <LandingFaq />
                <LandingContact />
                <LandingFinalCta />
            </main>
            <SiteFooter />
            <LandingStickyCta />
        </div>
    );
}
