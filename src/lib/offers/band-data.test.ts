import { describe, expect, it } from "vitest";
import { barShare, buildBandData, casablancaHour, endingSoon, pickupDayTime, walkingMinutes } from "@/lib/offers/band-data";
import type { PublicOffer } from "@/lib/offers/public-api";

const now = new Date("2030-11-10T18:55:00Z");
const HOUR = 3_600_000;

function offer(over: Partial<PublicOffer> & { id: string }): PublicOffer {
  return {
    title: "Panier", category: "BREAD_PASTRY", priceMinor: 2500, originalPriceMinor: 5000, quantityTotal: 5, availableUnits: 3,
    pickupStart: new Date(now.getTime() - HOUR).toISOString(), pickupEnd: new Date(now.getTime() + HOUR).toISOString(), distanceKm: null,
    merchant: { name: "Boulangerie Anfa", address: "1 rue", city: "Casablanca", district: "Maarif", pickupInstructions: null },
    ...over,
  } as PublicOffer;
}

const input = (offers: PublicOffer[], extra: Partial<Parameters<typeof buildBandData>[0]> = {}) => buildBandData({
  offers, total: offers.length, now, window: { from: "2030-11-10T18:55:00Z", to: "2030-11-10T23:59:00Z" }, base: "/offers", locale: "fr", ...extra,
});

describe("buildBandData", () => {
  it("counts baskets per category from the list and links each one to the window it counted", () => {
    const data = input([offer({ id: "1" }), offer({ id: "2" }), offer({ id: "3", category: "PREPARED_MEALS" })])!;
    expect(data.total).toBe(3);
    expect(data.categories.map((entry) => [entry.category, entry.count])).toEqual([["BREAD_PASTRY", 2], ["PREPARED_MEALS", 1]]);
    expect(data.categories[0].href).toBe("/offers?category=BREAD_PASTRY&pickupFrom=2030-11-10T18%3A55%3A00Z&pickupTo=2030-11-10T23%3A59%3A00Z&sort=pickup_end&page=0#kulha-offers-results");
  });

  it("prefers exact category counts when the list was truncated", () => {
    const data = input([offer({ id: "1" })], { total: 300, categoryCounts: { BREAD_PASTRY: 120, DRINKS: 4 } })!;
    expect(data.total).toBe(300);
    expect(data.categories.map((entry) => [entry.category, entry.count])).toEqual([["BREAD_PASTRY", 120], ["DRINKS", 4]]);
  });

  it("builds seven hour columns, marks the busiest, and links each hour to its own pickup window", () => {
    const data = input([offer({ id: "1" }), offer({ id: "2" })])!;
    expect(data.hours).toHaveLength(7);
    expect(data.hours.every((hour) => hour.href.includes("pickupFrom=") && hour.href.includes("pickupTo=") && hour.href.endsWith("#kulha-offers-results"))).toBe(true);
    expect(new Set(data.hours.map((hour) => hour.href)).size).toBe(7);
    expect(data.hours.filter((hour) => hour.isBusiest && hour.count > 0).length).toBeGreaterThan(0);
    expect(data.peakHour).not.toBeNull();
  });

  it("ignores sold-out and already finished baskets, and returns null when nothing is left to recommend", () => {
    expect(input([offer({ id: "1", availableUnits: 0 }), offer({ id: "2", pickupEnd: new Date(now.getTime() - 1000).toISOString() })])).toBeNull();
    expect(input([], { total: 0 })).toBeNull();
  });

  it("feeds the ticker with the soonest closing baskets, with whole-unit countdowns", () => {
    const data = input([
      offer({ id: "late", pickupEnd: new Date(now.getTime() + 2.5 * HOUR).toISOString() }),
      offer({ id: "soon", pickupEnd: new Date(now.getTime() + 38 * 60_000).toISOString(), merchant: { name: "Épicerie Souss", address: "", city: "", district: "", pickupInstructions: null } }),
    ])!;
    expect(data.ticker.map((item) => item.id)).toEqual(["soon", "late"]);
    expect(data.ticker[0]).toMatchObject({ merchantName: "Épicerie Souss", remaining: "38 min", href: "/offers/soon" });
    expect(data.ticker[1].remaining).toBe("2 h 30 min");
  });

  it("says evening from 18:00 Casablanca time and day before, whatever the host's tz database says about the offset", () => {
    // 20:30 UTC is 20:30 or 21:30 in Casablanca, 09:00 UTC is 09:00 or 10:00: both sides of 18:00 are unambiguous.
    expect(casablancaHour(new Date("2030-11-10T20:30:00Z"))).toBeGreaterThanOrEqual(20);
    for (const [iso, part] of [["2030-11-10T20:30:00Z", "evening"], ["2030-11-10T09:00:00Z", "day"]] as const) {
      const at = new Date(iso);
      const open = offer({ id: "1", pickupStart: new Date(at.getTime() - HOUR).toISOString(), pickupEnd: new Date(at.getTime() + HOUR).toISOString() });
      expect(input([open], { now: at })!.part).toBe(part);
    }
  });
});

describe("endingSoon", () => {
  it("keeps open baskets closing within 3 hours, soonest first, and limits the count", () => {
    const list = [
      offer({ id: "3h+", pickupEnd: new Date(now.getTime() + 3.5 * HOUR).toISOString() }),
      offer({ id: "b", pickupEnd: new Date(now.getTime() + 2 * HOUR).toISOString() }),
      offer({ id: "a", pickupEnd: new Date(now.getTime() + 0.5 * HOUR).toISOString() }),
      offer({ id: "sold", availableUnits: 0, pickupEnd: new Date(now.getTime() + 0.2 * HOUR).toISOString() }),
    ];
    expect(endingSoon(list, now, 4).map((o) => o.id)).toEqual(["a", "b"]);
    expect(endingSoon(list, now, 1).map((o) => o.id)).toEqual(["a"]);
  });
});

describe("small helpers", () => {
  it("scales bars against the busiest hour", () => {
    expect(barShare(14, [{ count: 14 }, { count: 7 }])).toBe(1);
    expect(barShare(7, [{ count: 14 }, { count: 7 }])).toBe(0.5);
    expect(barShare(0, [{ count: 0 }])).toBe(0);
  });
  it("walks 80 m a minute and never says 0 minutes", () => {
    expect(walkingMinutes(0.45)).toBe(6);
    expect(walkingMinutes(0.01)).toBe(1);
  });
  it("describes the pickup day and time in Casablanca time", () => {
    const start = Date.parse("2030-11-10T12:00:00Z");
    const today = pickupDayTime(start, start + 2 * HOUR, start - HOUR, "fr");
    expect(today.day).toBe("today");
    expect(today.time).toMatch(/^\d{2}:\d{2} – \d{2}:\d{2}$/);
    expect(pickupDayTime(start + 24 * HOUR, start + 26 * HOUR, start - HOUR, "fr").day).toBe("tomorrow");
    expect(pickupDayTime(start + 48 * HOUR, start + 50 * HOUR, start - HOUR, "fr").day).not.toMatch(/^(today|tomorrow)$/);
  });
});
