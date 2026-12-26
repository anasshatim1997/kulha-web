import { describe, expect, it } from "vitest";
import { computeIntroStats, DEFAULT_TOP_SLOT_HINTS, initialTopSlotState, resolveTopSlotState, type ResolveInput } from "@/lib/offers/top-slot";

describe("computeIntroStats", () => {
  it("quotes the best real discount and saving among purchasable baskets", () => {
    const stats = computeIntroStats([
      { priceMinor: 3374, originalPriceMinor: 5272, availableUnits: 2 },
      { priceMinor: 5266, originalPriceMinor: 10127, availableUnits: 1 },
      { priceMinor: 100, originalPriceMinor: 10000, availableUnits: 0 },
    ], 572);
    expect(stats).toEqual({ total: 572, maxDiscountPct: 48, maxSavingMinor: 4861 });
  });

  it("returns no numbers it cannot back up", () => {
    expect(computeIntroStats([{ priceMinor: 1000, originalPriceMinor: null, availableUnits: 3 }], 4)).toEqual({ total: 4, maxDiscountPct: null, maxSavingMinor: null });
  });

  it("returns null when there is nothing to buy", () => {
    expect(computeIntroStats([], 0)).toBeNull();
    expect(computeIntroStats([{ priceMinor: 1000, originalPriceMinor: 2000, availableUnits: 0 }], 5)).toBeNull();
  });
});

describe("initialTopSlotState (what the server paints)", () => {
  const options = { filtered: false, hasIntroContent: true };
  it("shows the intro to a newcomer", () => {
    expect(initialTopSlotState(DEFAULT_TOP_SLOT_HINTS, options)).toBe("intro");
  });
  it("hides it for returning buyers, a dismissed intro, filters or no content", () => {
    expect(initialTopSlotState({ ...DEFAULT_TOP_SLOT_HINTS, booked: true }, options)).toBe("none");
    expect(initialTopSlotState({ ...DEFAULT_TOP_SLOT_HINTS, introOff: true }, options)).toBe("none");
    expect(initialTopSlotState(DEFAULT_TOP_SLOT_HINTS, { ...options, filtered: true })).toBe("none");
    expect(initialTopSlotState(DEFAULT_TOP_SLOT_HINTS, { ...options, hasIntroContent: false })).toBe("none");
  });
  it("reserves space for the pickup strip when the last visit had one, even with filters on", () => {
    const hints = { ...DEFAULT_TOP_SLOT_HINTS, signedIn: true, booked: true, pickup: true };
    expect(initialTopSlotState(hints, options)).toBe("pending");
    expect(initialTopSlotState(hints, { ...options, filtered: true })).toBe("pending");
  });
  it("ignores a stale pickup hint for someone who is signed out", () => {
    expect(initialTopSlotState({ ...DEFAULT_TOP_SLOT_HINTS, pickup: true }, { ...options, filtered: true })).toBe("none");
  });
});

describe("resolveTopSlotState (what the browser settles on)", () => {
  const base: ResolveInput = {
    session: "customer", reservations: "ready", hasStripReservation: false, booked: false, dismissed: false, filtered: false, hasIntroContent: true, initial: "intro",
  };

  it("keeps the server paint until the session is known", () => {
    expect(resolveTopSlotState({ ...base, session: "loading", initial: "pending" })).toBe("pending");
  });
  it("lets a reminder beat everything, filters included", () => {
    expect(resolveTopSlotState({ ...base, hasStripReservation: true })).toBe("pickup");
    expect(resolveTopSlotState({ ...base, hasStripReservation: true, filtered: true, booked: true })).toBe("pickup");
  });
  it("shows the intro to a signed-in customer who never reserved, and hides it once they have", () => {
    expect(resolveTopSlotState(base)).toBe("intro");
    expect(resolveTopSlotState({ ...base, booked: true })).toBe("none");
  });
  it("drops a pending placeholder when there turns out to be nothing to collect", () => {
    expect(resolveTopSlotState({ ...base, booked: true, initial: "pending" })).toBe("none");
  });
  it("keeps the painted state while the API answers, and falls back calmly if it fails", () => {
    expect(resolveTopSlotState({ ...base, reservations: "loading", initial: "pending" })).toBe("pending");
    expect(resolveTopSlotState({ ...base, reservations: "error", initial: "pending", booked: true })).toBe("none");
  });
  it("serves anonymous visitors the intro, unless filtered or dismissed", () => {
    expect(resolveTopSlotState({ ...base, session: "anonymous", reservations: "idle" })).toBe("intro");
    expect(resolveTopSlotState({ ...base, session: "anonymous", reservations: "idle", dismissed: true })).toBe("none");
    expect(resolveTopSlotState({ ...base, session: "anonymous", reservations: "idle", filtered: true })).toBe("none");
  });
  it("never pitches a newcomer intro to shop or admin accounts", () => {
    expect(resolveTopSlotState({ ...base, session: "other" })).toBe("none");
  });
});
