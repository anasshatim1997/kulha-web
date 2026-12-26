import { siteCopy, type SiteLocale } from "@/lib/i18n/site-copy";
import { landingCopy } from "@/lib/i18n/landing-copy";
import { localePath } from "@/lib/navigation";
import { listPublicOffers, type PublicOffer } from "@/lib/offers/public-api";
import { OfferCard } from "@/components/offers/OfferCard";
import { Reveal } from "@/components/landing/motion/Reveal";
import { TrackedLink } from "@/components/landing/TrackedLink";
import { TrackedRegion } from "@/components/landing/TrackedRegion";
import shared from "./shared.module.css";
import styles from "./live-offers.module.css";

const HOME_OFFER_COUNT = 6;

type Loaded = { status: "ok"; offers: PublicOffer[] } | { status: "error" };

async function loadOffers(): Promise<Loaded> {
  try {
    const page = await listPublicOffers({ size: String(HOME_OFFER_COUNT) });
    return { status: "ok", offers: page.items.slice(0, HOME_OFFER_COUNT) };
  } catch {
    return { status: "error" };
  }
}

/**
 * Real offers from the public API, never sample data. Three honest states:
 * baskets exist -> the real cards; none yet -> the pilot message; API unavailable -> a neutral retry message.
 * Cards are the same `OfferCard` as the offers page, so price, countdown and sold-out handling stay identical.
 */
export async function LiveOffers({ locale }: { locale: SiteLocale }) {
  const t = siteCopy[locale];
  const l = landingCopy[locale].offers;
  const href = (path: string) => localePath(locale, path);
  const result = await loadOffers();

  if (result.status === "error") {
    return (
      <div className={styles.panel} role="status">
        <h3>{l.errorTitle}</h3>
        <p>{l.errorBody}</p>
        <TrackedLink href={href("/offers")} className={`${shared.btn} ${shared.btnForest}`} event="landing_offers_view_all" params={{ placement: "offers_error", locale }}>
          {l.viewAll}<span className={shared.arrow} aria-hidden="true">↗</span>
        </TrackedLink>
      </div>
    );
  }

  if (result.offers.length === 0) {
    return (
      <div className={styles.panel}>
        <h3>{t.trust.pilotTitle}</h3>
        <p>{t.trust.pilotBody}</p>
        <div className={styles.panelActions}>
          <TrackedLink href={href("/register")} className={`${shared.btn} ${shared.btnForest}`} event="landing_cta_click" params={{ placement: "offers_empty_primary", locale }}>
            {l.emptyCta}<span className={shared.arrow} aria-hidden="true">↗</span>
          </TrackedLink>
          <TrackedLink href={href("/merchant/apply")} className={`${shared.btn} ${shared.btnGhost}`} event="landing_shop_cta_click" params={{ placement: "offers_empty_secondary", locale }}>
            {t.trust.pilotSecondary}
          </TrackedLink>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* The offer-card styles are scoped to this wrapper in globals.css, so the cards look exactly as on /offers. */}
      <TrackedRegion event="landing_offer_click" params={{ placement: "live_offers", locale }} className={styles.cards}>
        <div className={styles.grid}>
          {result.offers.map((offer, i) => (
            <Reveal key={offer.id} delay={i * 90} className={styles.cell}>
              <OfferCard offer={offer} locale={locale} />
            </Reveal>
          ))}
        </div>
      </TrackedRegion>
      <div className={styles.more}>
        <TrackedLink href={href("/offers")} className={`${shared.btn} ${shared.btnForest}`} event="landing_offers_view_all" params={{ placement: "offers_more", locale }}>
          {l.viewAll}<span className={shared.arrow} aria-hidden="true">↗</span>
        </TrackedLink>
      </div>
    </>
  );
}
