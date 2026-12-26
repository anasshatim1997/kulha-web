import { describe, expect, it } from "vitest";
import { getOfferDiscount, highestOfferDiscount } from "./cinematic-discount";
import type { PublicOffer } from "./public-api";

const offer = (overrides: Partial<PublicOffer> = {}): PublicOffer => ({
  id: "offer-1", title: "Panier du jour", category: "SURPRISE_BASKET", priceMinor: 2500,
  originalPriceMinor: 4000, quantityTotal: 4, availableUnits: 2,
  pickupStart: "2026-12-15T17:00:00", pickupEnd: "2026-12-15T19:00:00",
  merchant: { name: "Commerce local", address: "Adresse", city: "Casablanca", district: null, pickupInstructions: null },
  ...overrides,
});

describe("cinematic offer discounts", () => {
  it("uses the requested floor calculation", () => {
    expect(getOfferDiscount(offer())).toBe(37);
  });
  it("ignores sold-out, invalid, non-positive and non-discounted prices", () => {
    expect(getOfferDiscount(offer({ availableUnits: 0 }))).toBeNull();
    expect(getOfferDiscount(offer({ priceMinor: 0 }))).toBeNull();
    expect(getOfferDiscount(offer({ priceMinor: -1 }))).toBeNull();
    expect(getOfferDiscount(offer({ originalPriceMinor: 2500 }))).toBeNull();
    expect(getOfferDiscount(offer({ originalPriceMinor: null }))).toBeNull();
    expect(getOfferDiscount(offer({ priceMinor: 2.5 }))).toBeNull();
  });
  it("returns the highest valid discount only", () => {
    const best = offer({ id: "best", priceMinor: 1000, originalPriceMinor: 5000 });
    expect(highestOfferDiscount([offer(), offer({ availableUnits: 0, priceMinor: 100, originalPriceMinor: 5000 }), best])).toEqual({ offer: best, percent: 80 });
  });
  it("returns no badge when no qualifying offer exists", () => {
    expect(highestOfferDiscount([offer({ availableUnits: 0 })])).toBeNull();
  });
});
