import type { PublicOffer } from "@/lib/offers/public-api";
import type { CartItem } from "./cart-utils";

export function cartItemFromOffer(offer: PublicOffer): CartItem {
  return {
    offerId: offer.id,
    title: offer.title,
    merchantName: offer.merchant.name,
    category: offer.category,
    imageUrl: offer.imageUrl ?? null,
    priceMinor: offer.priceMinor,
    originalPriceMinor: offer.originalPriceMinor,
    pickupStart: offer.pickupStart,
    pickupEnd: offer.pickupEnd,
    distanceKm: typeof offer.distanceKm === "number" ? offer.distanceKm : null,
    availableUnits: offer.availableUnits,
  };
}
