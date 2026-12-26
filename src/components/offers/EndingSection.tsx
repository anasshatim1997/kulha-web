import type { SiteLocale } from "@/lib/i18n/site-copy";
import type { PublicOffer } from "@/lib/offers/public-api";
import { bandCopy } from "@/lib/offers/band-copy";
import { OfferCard } from "@/components/offers/OfferCard";
import gridStyles from "./OfferProgressiveGrid.module.css";
import styles from "./EndingSection.module.css";

/** "Se termine bientôt": the soonest-closing baskets first, each with a live countdown and a draining bar. */
export function EndingSection({ locale, offers }: { locale: SiteLocale; offers: PublicOffer[] }) {
  const copy = bandCopy(locale);
  return (
    <section className={styles.section} aria-labelledby="kulha-ending-title">
      <div className={styles.head}>
        <div>
          <p className={styles.kicker}>{copy.endingKicker}</p>
          <h2 id="kulha-ending-title">{copy.endingTitle}</h2>
        </div>
        <p className={styles.hint}>{copy.endingHint}</p>
      </div>
      <div className={gridStyles.grid}>
        {offers.map((offer, index) => <OfferCard key={offer.id} offer={offer} locale={locale} ending priority={index === 0} staggerIndex={index} />)}
      </div>
    </section>
  );
}
