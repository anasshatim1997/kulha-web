"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Footprints, LocateFixed, MapPin, Plus } from "lucide-react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { useCart } from "@/components/cart/CartProvider";
import { flyToCart } from "@/components/cart/fly-to-cart";
import { useOptionalOfferNearby } from "@/components/offers/OfferNearbyContext";
import { trackOffersEvent } from "@/lib/analytics/offers-events";
import { bandCopy } from "@/lib/offers/band-copy";
import { walkingMinutes } from "@/lib/offers/band-data";
import { nearestAvailableOffer } from "@/lib/offers/banner-metrics";
import { formatDistance } from "@/lib/offers/design-copy";
import { getMadPriceDisplayParts } from "@/lib/offers/price-display";
import { searchNearbyOffers } from "@/lib/offers/nearby-client";
import { cartItemFromOffer } from "@/lib/cart/cart-item";
import { localePath } from "@/lib/navigation";
import styles from "./OffersBand.module.css";

type Locate = "idle" | "loading" | "error";

function currentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) { reject(new Error("unsupported")); return; }
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 });
  });
}

/** A compact nearby-offer card. It deliberately shows offer facts instead of a decorative fake map. */
export function BandNearest({ locale }: { locale: SiteLocale }) {
  const copy = bandCopy(locale);
  const nearby = useOptionalOfferNearby();
  const cart = useCart();
  const [locate, setLocate] = useState<Locate>("idle");
  const results = nearby?.results ?? null;
  const offer = results ? nearestAvailableOffer(results.items) : null;

  async function findMe() {
    if (!nearby) return;
    trackOffersEvent("band_locate", { locale });
    setLocate("loading");
    try {
      const position = await currentPosition();
      const page = await searchNearbyOffers({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        radiusMeters: 5000,
        availableOnly: true,
        page: 0,
        size: 20,
      });
      nearby.setResults(page);
      setLocate("idle");
    } catch {
      setLocate("error");
    }
  }

  if (!offer) {
    return (
      <aside className={styles.nearPanel} aria-label={copy.nearTitle}>
        <div className={styles.nearIntro}>
          <span className={styles.nearIcon}><MapPin size={21} strokeWidth={2.4} aria-hidden="true" /></span>
          <div className={styles.nearText}>
            <span className={styles.nearEyebrow}>{copy.nearTitle}</span>
            <p className={locate === "error" ? styles.nearError : styles.nearDescription}>
              {locate === "error" ? copy.locateError : results ? copy.nearEmpty : copy.locateBody}
            </p>
          </div>
        </div>
        {nearby && (
          <button type="button" className={styles.nearAction} onClick={() => void findMe()} disabled={locate === "loading"} aria-busy={locate === "loading"}>
            <LocateFixed size={17} strokeWidth={2.4} aria-hidden="true" />
            <span>{locate === "loading" ? copy.locating : copy.locateAction}</span>
          </button>
        )}
      </aside>
    );
  }

  const item = cartItemFromOffer(offer);
  const inCart = cart.has(item.offerId);
  const km = offer.distanceKm as number;
  const distance = formatDistance(km, locale) ?? "";
  const minutes = walkingMinutes(km);
  const hasOld = offer.originalPriceMinor !== null && offer.originalPriceMinor > offer.priceMinor;
  const now = getMadPriceDisplayParts(offer.priceMinor, locale);
  const nowAmount = now.fraction === "00" ? now.major : `${now.major},${now.fraction}`;
  const oldParts = hasOld ? getMadPriceDisplayParts(offer.originalPriceMinor as number, locale) : null;
  const old = oldParts ? `${oldParts.fraction === "00" ? oldParts.major : `${oldParts.major},${oldParts.fraction}`} ${oldParts.currency}` : null;

  return (
    <aside className={styles.nearPanel} aria-label={copy.nearTitle}>
      <div className={styles.nearIntro}>
        <span className={styles.nearIcon}><MapPin size={21} strokeWidth={2.4} aria-hidden="true" /></span>
        <div className={styles.nearText}>
          <span className={styles.nearEyebrow}>{copy.nearKicker}</span>
          <strong className={styles.nearMerchant}><bdi dir="auto">{offer.merchant.name}</bdi></strong>
          <span className={styles.nearDistance}>
            <Footprints size={15} strokeWidth={2.4} aria-hidden="true" />
            <bdi dir="ltr">{copy.walk(distance, minutes)}</bdi>
          </span>
        </div>
        <div className={styles.nearPrice}>
          {old && <s><bdi dir="ltr">{old}</bdi></s>}
          <strong><bdi dir="ltr">{nowAmount}<small>{now.currency}</small></bdi></strong>
        </div>
      </div>
      {offer.availableUnits > 0 && offer.availableUnits <= 5 && <span className={styles.nearStock}>{copy.left(offer.availableUnits)}</span>}
      {inCart ? (
        <Link className={`${styles.nearAction} ${styles.nearActionDone}`} href={localePath(locale, "/cart")} aria-label={`${offer.merchant.name}: ${copy.inBasket}`}>
          <Check size={17} strokeWidth={2.8} aria-hidden="true" /><span>{copy.inBasket}</span>
        </Link>
      ) : (
        <button
          type="button"
          className={styles.nearAction}
          aria-label={`${copy.addToBasket}: ${offer.merchant.name}`}
          data-cart-fly=""
          onClick={(event) => {
            if (cart.add(item) === "added") flyToCart(event.currentTarget, { imageUrl: item.imageUrl });
            trackOffersEvent("band_add_to_basket", { target: "nearest", value: offer.id, locale });
          }}
        >
          <Plus size={17} strokeWidth={2.8} aria-hidden="true" /><span>{copy.addToBasket}</span>
        </button>
      )}
    </aside>
  );
}
