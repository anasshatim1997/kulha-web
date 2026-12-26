import Link from "next/link";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import type { PublicOffer } from "@/lib/offers/public-api";
import { getMadDiscountPercent, getMadPriceDisplayParts } from "@/lib/offers/price-display";
import { OfferArt } from "@/components/offers/OfferArt";
import { localizedOfferPath } from "@/lib/offers/paths";
import { offerCategoryLabel } from "@/lib/offers/public-copy";
import styles from "./offer-detail.module.css";

/** Phone version of "more baskets": a swipeable rail of compact cards (the desktop grid uses the full card). */
export function RelatedRail({ offers, locale }: { offers: PublicOffer[]; locale: SiteLocale }) {
  return (
    <div className={styles.rail}>
      {offers.slice(0, 6).map((offer) => {
        const price = getMadPriceDisplayParts(offer.priceMinor, locale);
        const amount = price.fraction === "00" ? price.major : `${price.major},${price.fraction}`;
        const old = offer.originalPriceMinor && offer.originalPriceMinor > offer.priceMinor ? getMadPriceDisplayParts(offer.originalPriceMinor, locale) : null;
        const off = getMadDiscountPercent(offer.priceMinor, offer.originalPriceMinor);
        const tone = offer.category === "SURPRISE_BASKET" ? styles.railSurprise : "";
        return (
          <article className={styles.rcard} key={offer.id}>
            <div className={`${styles.rmedia} ${tone}`} style={offer.category === "SURPRISE_BASKET" ? undefined : { background: toneColor(offer.category) }}>
              <OfferArt category={offer.category} />
              {off !== null && <span className={styles.roff} aria-label={`−${off}%`}>−{off}%</span>}
            </div>
            <div className={styles.rbody}>
              <h3><Link className={styles.stretch} href={`${localizedOfferPath(locale, "/offers")}/${offer.id}`}><bdi dir="auto">{offer.merchant.name}</bdi></Link></h3>
              <p className={styles.rsub}><bdi dir="auto">{offer.title}</bdi> · {offerCategoryLabel(locale, offer.category)}</p>
              <p className={styles.cp}><b>{amount}<small>{price.currency}</small></b>{old && <del>{old.major} {old.currency}</del>}</p>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function toneColor(category: string): string {
  switch (category) {
    case "BREAD_PASTRY": return "#f6dfb5";
    case "PREPARED_MEALS": return "#f7d3c4";
    case "FRUIT_VEG": return "#e6f0c9";
    case "DRINKS": return "#d6ebe3";
    default: return "#dcebc6";
  }
}
