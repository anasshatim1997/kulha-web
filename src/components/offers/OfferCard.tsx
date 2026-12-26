"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { localizedOfferPath } from "@/lib/offers/paths";
import { formatPickupWindow } from "@/lib/offers/format";
import { getMadPriceDisplayParts } from "@/lib/offers/price-display";
import { publicOfferCopy } from "@/lib/offers/public-copy";
import { formatDistance } from "@/lib/offers/design-copy";
import { marketplaceCopy } from "@/lib/offers/marketplace-copy";
import type { PublicOffer } from "@/lib/offers/public-api";
import { EndingBar } from "@/components/offers/EndingBar";
import { OfferArt } from "@/components/offers/OfferArt";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { cartItemFromOffer } from "@/lib/cart/cart-item";
import styles from "./offer-card.module.css";

export function OfferCard({ id, offer, locale, pickupWindowOverride, priority, staggerIndex, ending, featured = false }: {
  id?: string;
  offer: PublicOffer;
  locale: SiteLocale;
  pickupWindowOverride?: string;
  priority?: boolean;
  staggerIndex?: number;
  ending?: boolean;
  /** The first real result may take the larger editorial slot in the marketplace grid. */
  featured?: boolean;
}) {
  const copy = marketplaceCopy(locale);
  const publicCopy = publicOfferCopy(locale);
  const href = localizedOfferPath(locale, `/offers/${offer.id}`);
  const hasReferencePrice = Number.isSafeInteger(offer.priceMinor)
    && offer.priceMinor > 0
    && Number.isSafeInteger(offer.originalPriceMinor)
    && (offer.originalPriceMinor as number) > offer.priceMinor;
  const soldOut = offer.availableUnits <= 0;
  const price = getMadPriceDisplayParts(offer.priceMinor, locale).full;
  const originalPrice = hasReferencePrice
    ? getMadPriceDisplayParts(offer.originalPriceMinor as number, locale).full
    : null;
  const savings = hasReferencePrice
    ? getMadPriceDisplayParts((offer.originalPriceMinor as number) - offer.priceMinor, locale).full
    : null;
  const discountPercent = hasReferencePrice
    ? Math.floor((((offer.originalPriceMinor as number) - offer.priceMinor) / (offer.originalPriceMinor as number)) * 100)
    : null;
  const pickupWindow = pickupWindowOverride ?? (offer.pickupStart && offer.pickupEnd
    ? (() => { try { return formatPickupWindow(offer.pickupStart, offer.pickupEnd, locale); } catch { return publicCopy.notProvided; } })()
    : publicCopy.notProvided);
  const distance = formatDistance(offer.distanceKm, locale);
  const hasLowStock = !soldOut && offer.availableUnits <= 5;
  const hasCriticalStock = !soldOut && offer.availableUnits <= 2;
  const [stockPop, setStockPop] = useState(false);
  const [imageBroken, setImageBroken] = useState(false);
  const previousUnits = useRef(offer.availableUnits);
  const stockTimer = useRef<number | null>(null);

  useEffect(() => {
    if (previousUnits.current === 2 && offer.availableUnits === 1) {
      setStockPop(true);
      if (stockTimer.current !== null) window.clearTimeout(stockTimer.current);
      stockTimer.current = window.setTimeout(() => setStockPop(false), 420);
    }
    previousUnits.current = offer.availableUnits;
    return () => { if (stockTimer.current !== null) window.clearTimeout(stockTimer.current); };
  }, [offer.availableUnits]);

  const style: CSSProperties | undefined = staggerIndex !== undefined && staggerIndex >= 0 && staggerIndex < 8
    ? { animationDelay: `${staggerIndex * 45}ms` }
    : undefined;
  const categoryClass = categoryTone(offer.category);
  const featureLabel = locale === "ar" ? "اكتشف هذه السلة" : locale === "en" ? "A basket worth a closer look" : "Un panier à découvrir";
  const merchantLine = [offer.merchant.name, offer.merchant.city, distance].filter(Boolean).join(" · ");

  return (
    <article
      id={id}
      className={`${styles.card} ${styles[categoryClass]}${featured && !soldOut ? ` ${styles.featured}` : ""}${soldOut ? ` ${styles.soldOut}` : ""}${style ? ` ${styles.enter}` : ""}`}
      style={style}
    >
      <div className={styles.media}>
        {offer.imageUrl && !imageBroken ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={offer.imageUrl}
            alt={`${offer.title} — ${offer.merchant.name}`}
            className={styles.photo}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            onError={() => setImageBroken(true)}
          />
        ) : (
          <div className={styles.art} aria-label={copy.photoUnavailable} role="img">
            <OfferArt category={offer.category} />
          </div>
        )}
        {soldOut ? (
          <span className={`${styles.pill} ${styles.pillSold}`}>{copy.soldOut}</span>
        ) : featured || hasLowStock ? (
          <span className={`${styles.pill} ${hasCriticalStock ? styles.pillHot : ""} ${stockPop ? styles.stockPop : ""}`}>
            <span className={styles.pillDot} aria-hidden="true" />
            {copy.stockLeft.replace("{count}", String(offer.availableUnits))}
          </span>
        ) : null}
        {discountPercent !== null && discountPercent > 0 && (
          <span className={styles.off} aria-label={locale === "ar" ? `خصم ${discountPercent}٪` : locale === "en" ? `${discountPercent}% off` : `Réduction de ${discountPercent} %`}>
            {locale === "ar" ? `-${discountPercent}٪` : `-${discountPercent}%`}
          </span>
        )}
      </div>

      <div className={styles.body}>
        {featured && <span className={styles.featureLabel}>{featureLabel}</span>}
        <div className={styles.identity}>
          <h3><Link className={styles.stretch} href={href}><bdi dir="auto">{offer.title}</bdi></Link></h3>
          <p className={styles.sub}><bdi dir="auto">{merchantLine}</bdi></p>
        </div>
        <div className={styles.when}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
          <span className={styles.whenLabel}>{copy.pickupWindow}</span>
          <strong><bdi dir="auto">{pickupWindow}</bdi></strong>
        </div>
        {ending && offer.pickupEnd && !soldOut && <EndingBar pickupStart={offer.pickupStart} pickupEnd={offer.pickupEnd} locale={locale} />}
        {savings && (
          <p className={styles.saving}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14Z" /><path d="M5 19c3-4 6-6 9-8" /></svg>
            <span>{copy.savings} <strong>{savings}</strong></span>
          </p>
        )}
        <div className={styles.foot}>
          <div className={styles.price}>
            <strong>{price}</strong>
            {originalPrice && <del>{originalPrice}</del>}
          </div>
          {soldOut ? (
            <Link href={href} className={styles.ghost}>{copy.details}</Link>
          ) : (
            <AddToCartButton item={cartItemFromOffer(offer)} locale={locale} variant="card" />
          )}
        </div>
      </div>
    </article>
  );
}

function categoryTone(category: string): "toneBread" | "toneMeal" | "toneGrocery" | "toneProduce" | "toneDrink" | "toneSurprise" | "toneOther" {
  switch (category) {
    case "BREAD_PASTRY": return "toneBread";
    case "PREPARED_MEALS": return "toneMeal";
    case "GROCERIES": return "toneGrocery";
    case "FRUIT_VEG": return "toneProduce";
    case "DRINKS": return "toneDrink";
    case "SURPRISE_BASKET": return "toneSurprise";
    default: return "toneOther";
  }
}
