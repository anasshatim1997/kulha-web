import { getMadDiscountPercent } from "@/lib/offers/price-display";

/**
 * The single slot at the top of /offers. One surface, four states, strict priority:
 * pickup reminder > first-basket intro > nothing. `pending` only reserves space while we find out.
 */
export type TopSlotState = "none" | "pending" | "pickup" | "intro";
export type TopSlotVariant = "A" | "B";
export type SessionKind = "loading" | "anonymous" | "customer" | "other";
export type ReservationsPhase = "idle" | "loading" | "ready" | "error";

/** What the server can know from first-party cookies, so the first paint is already correct. */
export type TopSlotHints = {
  signedIn: boolean;
  variant: TopSlotVariant;
  /** The person closed the intro. */
  introOff: boolean;
  /** The person has reserved at least once: they are not a newcomer any more. */
  booked: boolean;
  /** The last visit saw a pickup coming up soon. */
  pickup: boolean;
};

export const DEFAULT_TOP_SLOT_HINTS: TopSlotHints = { signedIn: false, variant: "A", introOff: false, booked: false, pickup: false };

export type IntroStats = {
  total: number;
  maxDiscountPct: number | null;
  maxSavingMinor: number | null;
};

type StatOffer = { priceMinor: number; originalPriceMinor?: number | null; availableUnits: number };

/** Real numbers only. Without a purchasable basket there is nothing to sell, so there is no intro. */
export function computeIntroStats(items: readonly StatOffer[], total: number): IntroStats | null {
  const available = items.filter((offer) => offer.availableUnits > 0);
  if (!available.length || !Number.isFinite(total) || total <= 0) return null;
  let maxDiscountPct = 0;
  let maxSavingMinor = 0;
  for (const offer of available) {
    const pct = getMadDiscountPercent(offer.priceMinor, offer.originalPriceMinor) ?? 0;
    if (pct > maxDiscountPct) maxDiscountPct = Math.min(99, pct);
    const saving = offer.originalPriceMinor && offer.originalPriceMinor > offer.priceMinor ? offer.originalPriceMinor - offer.priceMinor : 0;
    if (saving > maxSavingMinor) maxSavingMinor = saving;
  }
  return { total, maxDiscountPct: maxDiscountPct > 0 ? maxDiscountPct : null, maxSavingMinor: maxSavingMinor > 0 ? maxSavingMinor : null };
}

function introEligible(input: { filtered: boolean; hasIntroContent: boolean; dismissed: boolean; booked: boolean }): boolean {
  return !input.filtered && input.hasIntroContent && !input.dismissed && !input.booked;
}

/** What the server renders (and what the client renders until real data arrives), so hydration always matches. */
export function initialTopSlotState(hints: TopSlotHints, options: { filtered: boolean; hasIntroContent: boolean }): TopSlotState {
  if (hints.signedIn && hints.pickup) return "pending";
  return introEligible({ ...options, dismissed: hints.introOff, booked: hints.booked }) ? "intro" : "none";
}

export type ResolveInput = {
  session: SessionKind;
  reservations: ReservationsPhase;
  /** A reservation to collect within the strip horizon. */
  hasStripReservation: boolean;
  /** Cookie hint or API history: the person has reserved before. */
  booked: boolean;
  dismissed: boolean;
  filtered: boolean;
  hasIntroContent: boolean;
  initial: TopSlotState;
};

export function resolveTopSlotState(input: ResolveInput): TopSlotState {
  if (input.session === "loading") return input.initial;
  if (input.session === "other") return "none";
  if (input.session === "customer" && (input.reservations === "idle" || input.reservations === "loading")) {
    // Still asking the API: keep what was painted, but a reminder we already know about wins.
    return input.hasStripReservation ? "pickup" : input.initial;
  }
  if (input.hasStripReservation) return "pickup";
  return introEligible(input) ? "intro" : "none";
}
