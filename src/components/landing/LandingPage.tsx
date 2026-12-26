import { Suspense } from "react";
import { siteCopy, type SiteLocale } from "@/lib/i18n/site-copy";
import { landingCopy } from "@/lib/i18n/landing-copy";
import { LandingLoadGate } from "@/components/landing/LandingLoadGate";
import { MotionMode } from "@/components/landing/motion/MotionMode";
import { LandingNav } from "@/components/landing/LandingTop";
import { HeroSection } from "@/components/landing/HeroSection";
import { BagScene } from "@/components/landing/BagScene";
import { headings } from "@/lib/i18n/landing-headings";
import { LiveTicker } from "@/components/landing/LiveTicker";
import { LiveOffers } from "@/components/landing/LiveOffers";
import { OffersSkeleton } from "@/components/landing/OffersSkeleton";
import { SectionHead } from "@/components/landing/SectionHead";
import { HowItWorksScene } from "@/components/landing/HowItWorksScene";
import { ShopsSection } from "@/components/landing/ShopsSection";
import { FaqSection } from "@/components/landing/FaqSection";
import { Categories, Pledge, Closer } from "@/components/landing/LandingBands";
import shared from "./shared.module.css";

const LOADING_COPY: Record<SiteLocale, { message: string; label: string }> = {
    fr: { message: "On prépare votre page…", label: "Chargement de la page" },
    en: { message: "Getting your page ready…", label: "Loading page" },
    ar: { message: "نحضّر صفحتك…", label: "جارٍ تحميل الصفحة" },
};

export function LandingPage({ locale = "fr" }: { locale?: SiteLocale }) {
    const t = siteCopy[locale];
    const offers = landingCopy[locale].offers;

    return (
        <>
        {/* Without JS the gate can never open: show the page and let animations run normally. */}
        <noscript><style>{".landing-gate{display:none!important}.landing[data-landing-ready=false] *{animation-play-state:running!important}"}</style></noscript>
        {/* Must stay directly before the .landing root: the gate finds the root as its next sibling. */}
        <LandingLoadGate message={LOADING_COPY[locale].message} label={LOADING_COPY[locale].label} />
        {/* data-landing-ready is flipped on the DOM by the gate; data-motion is set by MotionMode. React must not own either. */}
        <div className={`landing locale-${locale} ${shared.theme}`} dir={t.dir} lang={t.localeTag} data-landing-root="" data-landing-ready="false">
            <MotionMode />
            <LandingNav locale={locale} />
            <HeroSection locale={locale} />
            <Suspense fallback={null}><LiveTicker locale={locale} /></Suspense>
            <Categories locale={locale} />
            <section id="discover-baskets" className={`${shared.section} ${shared.theme}`} aria-labelledby="offers-title">
                <div className={shared.wrap}>
                    <SectionHead kicker={offers.kicker} id="offers-title" title={headings[locale].offers} lead={offers.lead} />
                    <div style={{ marginBlockStart: "clamp(32px, 5vw, 56px)" }}>
                        <Suspense fallback={<OffersSkeleton label={offers.loadingLabel} />}>
                            <LiveOffers locale={locale} />
                        </Suspense>
                    </div>
                </div>
            </section>

            <BagScene locale={locale} />


            <HowItWorksScene locale={locale} />
            <Pledge locale={locale} />
            <ShopsSection locale={locale} />
            <FaqSection locale={locale} />
            <Closer locale={locale} />
        </div>
        </>
    );
}
