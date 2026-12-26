import type { PublicOffer } from "@/lib/offers/public-api";

export type ValidOfferDiscount = {
  offer: PublicOffer;
  percent: number;
};

/** Returns a discount only when the offer is available and both minor-unit prices are valid. */
export function getOfferDiscount(offer: PublicOffer): number | null {
  const price = offer.priceMinor;
  const original = offer.originalPriceMinor;
  if (!Number.isSafeInteger(offer.availableUnits) || offer.availableUnits <= 0) return null;
  if (!Number.isSafeInteger(price) || price <= 0) return null;
  if (!Number.isSafeInteger(original) || original === null || original <= 0 || original <= price) return null;
  return Math.floor(((original - price) / original) * 100);
}

/** Highest valid discount in the offers actually supplied by the public API. */
export function highestOfferDiscount(offers: readonly PublicOffer[]): ValidOfferDiscount | null {
  let best: ValidOfferDiscount | null = null;
  for (const offer of offers) {
    const percent = getOfferDiscount(offer);
    if (percent === null || percent <= 0) continue;
    if (!best || percent > best.percent || (percent === best.percent && offer.originalPriceMinor! - offer.priceMinor > best.offer.originalPriceMinor! - best.offer.priceMinor)) {
      best = { offer, percent };
    }
  }
  return best;
}
