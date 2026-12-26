import { describe, expect, it } from "vitest";
import {
  CART_MAX_ITEMS, addToCart, buildTimeline, cartTotals, endingSoonest, hourCounts, nearestOffer,
  parseCart, peakIndex, removeFromCart, sharedWindow, walkingMinutes, type CartItem,
} from "./cart-utils";

function item(id: string, start: string, end: string, price = 4000, original: number | null = 11000): CartItem {
  return { offerId: id, title: id, merchantName: "M", category: "OTHER", imageUrl: null, priceMinor: price, originalPriceMinor: original, pickupStart: start, pickupEnd: end, distanceKm: 1, availableUnits: 3 };
}
const cafe = item("cafe", "2026-12-10T19:19:00Z", "2026-12-10T22:19:00Z");
const souss = item("souss", "2026-12-10T18:45:00Z", "2026-12-10T20:30:00Z", 3500, 9500);

describe("cart storage", () => {
  it("ignores malformed storage and duplicates", () => {
    expect(parseCart(null)).toEqual([]);
    expect(parseCart("{oops")).toEqual([]);
    expect(parseCart(JSON.stringify({ a: 1 }))).toEqual([]);
    expect(parseCart(JSON.stringify([cafe, cafe, { offerId: 3 }]))).toEqual([cafe]);
  });
  it("adds once, removes, and caps the size", () => {
    expect(addToCart([], cafe).status).toBe("added");
    expect(addToCart([cafe], cafe).status).toBe("exists");
    const full = Array.from({ length: CART_MAX_ITEMS }, (_, i) => item(`o${i}`, cafe.pickupStart, cafe.pickupEnd));
    expect(addToCart(full, item("extra", cafe.pickupStart, cafe.pickupEnd)).status).toBe("full");
    expect(removeFromCart([cafe, souss], "cafe")).toEqual([souss]);
  });
});

describe("totals", () => {
  it("sums prices and only counts real reference prices as savings", () => {
    expect(cartTotals([cafe, souss])).toEqual({ totalMinor: 7500, regularMinor: 20500, savingsMinor: 13000 });
    expect(cartTotals([item("x", cafe.pickupStart, cafe.pickupEnd, 5000, null)]).savingsMinor).toBe(0);
    expect(cartTotals([item("y", cafe.pickupStart, cafe.pickupEnd, 5000, 4000)]).savingsMinor).toBe(0);
  });
});

describe("shared pickup window", () => {
  it("returns the overlap of all windows", () => {
    const shared = sharedWindow([cafe, souss]);
    expect(shared && new Date(shared.start).toISOString()).toBe("2026-12-10T19:19:00.000Z");
    expect(shared && new Date(shared.end).toISOString()).toBe("2026-12-10T20:30:00.000Z");
  });
  it("is null when windows do not overlap or are invalid", () => {
    expect(sharedWindow([cafe, item("late", "2026-12-10T23:00:00Z", "2026-12-10T23:30:00Z")])).toBeNull();
    expect(sharedWindow([item("bad", "nope", "nope")])).toBeNull();
  });
  it("builds a timeline rounded to whole hours with a now marker only inside the axis", () => {
    const now = Date.parse("2026-12-10T18:55:00Z");
    const tl = buildTimeline([cafe, souss], now);
    expect(tl).not.toBeNull();
    expect(new Date(tl!.startMs).toISOString()).toBe("2026-12-10T18:00:00.000Z");
    expect(new Date(tl!.endMs).toISOString()).toBe("2026-12-10T23:00:00.000Z");
    expect(tl!.hours).toHaveLength(6);
    expect(tl!.shared!.left).toBeCloseTo(26.33, 1);
    expect(tl!.nowLeft).toBeCloseTo(18.33, 1);
    expect(buildTimeline([cafe], Date.parse("2026-12-11T10:00:00Z"))!.nowLeft).toBeNull();
  });
});

describe("banner data", () => {
  const offers = [
    { pickupStart: "2026-12-10T17:00:00Z", pickupEnd: "2026-12-10T19:30:00Z", availableUnits: 2 },
    { pickupStart: "2026-12-10T19:00:00Z", pickupEnd: "2026-12-10T21:00:00Z", availableUnits: 1 },
    { pickupStart: "2026-12-10T19:00:00Z", pickupEnd: "2026-12-10T21:00:00Z", availableUnits: 0 },
  ];
  const hours = [17, 18, 19, 20, 21].map((h) => Date.parse(`2026-12-10T${h}:00:00Z`));
  it("counts available offers whose window covers each hour", () => {
    expect(hourCounts(offers, hours)).toEqual([1, 1, 2, 1, 0]);
  });
  it("finds the busiest hour, earliest on ties, and -1 when empty", () => {
    expect(peakIndex([1, 1, 2, 1, 0])).toBe(2);
    expect(peakIndex([2, 2])).toBe(0);
    expect(peakIndex([0, 0])).toBe(-1);
  });
  it("picks the nearest reservable offer and ignores missing distances", () => {
    const list = [
      { id: "a", distanceKm: 2, availableUnits: 1 },
      { id: "b", distanceKm: 0.45, availableUnits: 2 },
      { id: "c", distanceKm: 0.1, availableUnits: 0 },
      { id: "d", distanceKm: null, availableUnits: 5 },
    ];
    expect(nearestOffer(list)?.id).toBe("b");
    expect(nearestOffer([{ distanceKm: null, availableUnits: 1 }])).toBeNull();
    expect(walkingMinutes(0.45)).toBe(5);
    expect(walkingMinutes(0.01)).toBe(1);
  });
  it("lists the offers ending soonest and skips sold out or ended ones", () => {
    const now = Date.parse("2026-12-10T18:00:00Z");
    const list = [
      { id: "late", pickupEnd: "2026-12-10T22:00:00Z", availableUnits: 1 },
      { id: "soon", pickupEnd: "2026-12-10T19:00:00Z", availableUnits: 1 },
      { id: "gone", pickupEnd: "2026-12-10T18:30:00Z", availableUnits: 0 },
      { id: "over", pickupEnd: "2026-12-10T17:00:00Z", availableUnits: 3 },
    ];
    expect(endingSoonest(list, 4, now).map((o) => o.id)).toEqual(["soon", "late"]);
  });
});
