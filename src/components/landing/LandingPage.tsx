import Link from "next/link";
import { siteCopy, type SiteLocale } from "@/lib/i18n/site-copy";
import { AnimatedHeroTitle } from "@/components/landing/AnimatedHeroTitle";
import { MarketplacePlayground } from "@/components/landing/MarketplacePlayground";
import { LandingLoadGate } from "@/components/landing/LandingLoadGate";
import { BasketDiscovery } from "@/components/landing/BasketDiscovery";
import { localePath } from "@/lib/navigation";
import styles from "./LandingPage.module.css";

const LOADING_COPY: Record<SiteLocale, { message: string; label: string }> = {
    fr: { message: "On prépare votre page…", label: "Chargement de la page" },
    en: { message: "Getting your page ready…", label: "Loading page" },
    ar: { message: "نحضّر صفحتك…", label: "جارٍ تحميل الصفحة" },
};

const HERO_ART_COPY = {
    fr: {
        brand: "KULHA!",
        eyebrow: "Aujourd’hui, près de vous",
        headline: "De bonnes choses. À prix doux.",
        location: "Votre quartier · Casablanca",
        bakery: "Panier boulangerie",
        bakeryDetail: "Pain frais · douceurs du jour",
        meal: "Panier gourmand",
        mealDetail: "Une surprise préparée pour vous",
        pickup: "Retrait aujourd’hui",
        available: "Encore quelques paniers",
        discount: "Jusqu’à -47%",
        sticker: "Une belle trouvaille",
    },
    en: {
        brand: "KULHA!",
        eyebrow: "Today, around you",
        headline: "Good food. Better prices.",
        location: "Your neighbourhood · Casablanca",
        bakery: "Bakery basket",
        bakeryDetail: "Fresh bread · daily treats",
        meal: "Surprise basket",
        mealDetail: "A little something made for you",
        pickup: "Collect today",
        available: "A few baskets left",
        discount: "Up to -47%",
        sticker: "A lovely local find",
    },
    ar: {
        brand: "KULHA!",
        eyebrow: "اليوم بالقرب منك",
        headline: "خيرات لذيذة. بأسعار ألطف.",
        location: "حيّك · الدار البيضاء",
        bakery: "سلة المخبوزات",
        bakeryDetail: "خبز طازج · حلويات اليوم",
        meal: "سلة مفاجآت",
        mealDetail: "اختيارات أُعدّت لك",
        pickup: "استلام اليوم",
        available: "بضعة سلال متبقية",
        discount: "حتى ‎-47%",
        sticker: "اكتشاف جميل من الحي",
    },
} as const;

export function LandingPage({ locale = "fr" }: { locale?: SiteLocale }) {
    const t = siteCopy[locale];
    const art = HERO_ART_COPY[locale];
    const href = (path: string) => localePath(locale, path);

    return (
        <>
        <noscript><style>{".landing-gate{display:none!important}.landing[data-landing-ready=false] *{animation-play-state:running!important}"}</style></noscript>
        <LandingLoadGate message={LOADING_COPY[locale].message} label={LOADING_COPY[locale].label} />
        <div className={`landing locale-${locale} ${styles.newDirection}`} dir={t.dir} lang={t.localeTag} data-landing-ready="false">
            <section className="hero-section" aria-labelledby="hero-title">
                <div className="hero-inner">
                    <div className="hero-copy" dir={t.dir}>
                        <p className="eyebrow"><span className="eyebrow-dot" aria-hidden="true" />{t.hero.kicker}</p>
                        <h1 id="hero-title"><AnimatedHeroTitle phrases={t.hero.rotatingTitles} /></h1>
                        <p className="hero-lead">{t.hero.lead}</p>
                        <div className="hero-actions">
                            <Link href={href("/register")} className="button button-yellow">{t.hero.primary}<span aria-hidden="true">↗</span></Link>
                            <Link href="#how" className="button button-outline">{t.hero.secondary}<span aria-hidden="true">↓</span></Link>
                        </div>
                        <div className="hero-proof" aria-label="Kulha pickup model">
                            <span><i aria-hidden="true">✓</i>{locale === "ar" ? "حجز بسيط" : locale === "en" ? "Easy reservation" : "Réservation simple"}</span>
                            <span><i aria-hidden="true">✓</i>{locale === "ar" ? "أسعار مخفضة" : locale === "en" ? "Reduced prices" : "Prix réduits"}</span>
                            <span><i aria-hidden="true">✓</i>{locale === "ar" ? "الاستلام من المتجر" : locale === "en" ? "Collect in store" : "Retrait en boutique"}</span>
                        </div>
                        <p className="hero-note"><span aria-hidden="true">✳</span>{t.hero.note}</p>
                    </div>
                    <div className="hero-mobile-art" aria-hidden="true">
                        <div className="landing-phone-orbit landing-orbit-one" />
                        <div className="landing-phone-orbit landing-orbit-two" />
                        <div className="landing-phone-shell">
                            <div className="landing-phone-camera" />
                            <div className="landing-phone-screen" dir={locale === "ar" ? "rtl" : "ltr"}>
                                <div className="landing-phone-top"><strong>{art.brand}</strong><span>● ● ●</span></div>
                                <div className="landing-phone-greeting">{art.eyebrow}</div>
                                <h2>{art.headline}</h2>
                                <div className="landing-phone-location"><span>⌖</span>{art.location}</div>
                                <div className="landing-phone-offer landing-offer-bakery">
                                    <span className="landing-phone-food" aria-hidden="true">🥐</span>
                                    <span className="landing-phone-offer-copy"><strong>{art.bakery}</strong><small>{art.bakeryDetail}</small><b>29 DH</b></span>
                                    <span className="landing-phone-discount">−47%</span>
                                </div>
                                <div className="landing-phone-offer landing-offer-meal">
                                    <span className="landing-phone-food" aria-hidden="true">🥗</span>
                                    <span className="landing-phone-offer-copy"><strong>{art.meal}</strong><small>{art.mealDetail}</small><b>39 DH</b></span>
                                </div>
                                <div className="landing-phone-pickup"><span>◷</span><strong>{art.pickup}</strong><small>{art.available}</small></div>
                                <div className="landing-phone-tabs"><span>⌂</span><span>⌕</span><span>♡</span><span>●</span></div>
                            </div>
                        </div>
                        <span className="landing-phone-price-sticker">{art.discount}</span>
                        <span className="landing-phone-find-sticker"><b aria-hidden="true">✳</b>{art.sticker}</span>
                        <span className="landing-phone-spark landing-spark-one" aria-hidden="true">✳</span>
                        <span className="landing-phone-spark landing-spark-two" aria-hidden="true">✦</span>
                    </div>
                </div>
                <div className="hero-bottomline"><span>{locale === "ar" ? "اكتشافات من متاجر الحي · أسعار ألطف · هدر أقل" : locale === "en" ? "Local food finds · better prices · less waste" : "Les bonnes trouvailles du quartier · des prix doux · moins de gaspillage"}</span><a href="#how" className="scroll-cue">{locale === "ar" ? "اكتشف كيف تعمل" : locale === "en" ? "DISCOVER HOW IT WORKS" : "DÉCOUVRIR LE CONCEPT"} <b aria-hidden="true">↓</b></a></div>
            </section>

            <section id="how" className="section section-how">
                <div className="section-heading"><p className="section-kicker">{locale === "ar" ? "بكل سهولة" : locale === "en" ? "HOW IT WORKS" : "COMMENT ÇA MARCHE"}</p><h2>{t.how.title}</h2><p>{t.how.lead}</p></div>
                <div className="steps-grid">{t.how.steps.map((step, i) => <article className="step-card" key={step[0]}><div className="step-top"><span className="step-number">{["18:30", "18:45", "19:10"][i]}</span><span className="step-symbol" aria-hidden="true">{["⌕", "＋", "↗"][i]}</span></div><h3>{step[0]}</h3><p>{step[1]}</p><div className="step-line" /></article>)}</div>
            </section>

            <BasketDiscovery locale={locale} />

            <MarketplacePlayground locale={locale} />

            <section className="section faq-section" id="faq">
                <div className="faq-intro" dir={t.dir}><p className="section-kicker">FAQ</p><h2>{t.faq.title}</h2><p>{t.faq.lead}</p><Link href={href("/faq")} className="text-link">{locale === "ar" ? "جميع الأسئلة" : locale === "en" ? "All questions" : "Toutes les questions"} <b aria-hidden="true">↗</b></Link></div>
                <div className="faq-list">{t.faq.items.slice(0, 5).map((item, i) => <details className="faq-item" key={item[0]} open={i === 0}><summary>{item[0]}<b aria-hidden="true">＋</b></summary><p>{item[1]}</p></details>)}</div>
            </section>
        </div>
        </>
    );
}
