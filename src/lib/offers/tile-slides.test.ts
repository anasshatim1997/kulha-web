import { describe, expect, it } from "vitest";
import type { PublicOffer } from "@/lib/offers/public-api";
import {
  DEAL_MIN_PERCENT, buildTileSlides, casablancaHour, discountPercent, formatClock, hourDeadline,
  schematicPoints, selectDeal, selectHour, selectSurprise, selectTour,
} from "@/lib/offers/tile-slides";

/** Morocco has been on GMT since 20 September 2026, so these 2030 Casablanca wall-clock times are also UTC. */
const at = (hhmm: string) => new Date(`2030-11-10T${hhmm}:00Z`).toISOString();
const NOW = Date.parse(at("18:42"));

function offer(id: string, over: Partial<PublicOffer> = {}): PublicOffer {
  return {
    id, title: `Panier ${id}`, category: "BREAD_PASTRY", priceMinor: 2000, originalPriceMinor: 4000, quantityTotal: 5, availableUnits: 3,
    pickupStart: at("18:00"), pickupEnd: at("22:00"),
    merchant: { name: `Commerce ${id}`, address: `${id} rue du Marché`, city: "Casablanca", district: "Maarif", pickupInstructions: null },
    ...over,
  };
}
const at2 = (lat: number, lng: number) => ({ merchant: { name: "x", address: "x", city: "Casablanca", district: "Maarif", pickupInstructions: null, latitude: lat, longitude: lng } });
const shop = (id: string, lat: number, lng: number, over: Partial<PublicOffer> = {}): PublicOffer =>
  offer(id, { ...over, merchant: { ...at2(lat, lng).merchant, name: `Commerce ${id}`, address: `${id} rue` } });

describe("discount maths", () => {
  it("rounds down exactly like the basket cards, so the tile never promises more than the card", () => {
    expect(discountPercent(offer("a", { priceMinor: 2119, originalPriceMinor: 3999 }))).toBe(47);
    expect(discountPercent(offer("b", { priceMinor: 100, originalPriceMinor: 300 }))).toBe(66);
  });
  it("is null without a real reference price", () => {
    expect(discountPercent(offer("a", { originalPriceMinor: null }))).toBeNull();
    expect(discountPercent(offer("b", { priceMinor: 500, originalPriceMinor: 500 }))).toBeNull();
    expect(discountPercent(offer("c", { priceMinor: 0, originalPriceMinor: 500 }))).toBeNull();
  });
});

describe("selectDeal", () => {
  it("picks the biggest saving in DH, not the biggest percentage", () => {
    const smallButDeep = offer("deep", { priceMinor: 500, originalPriceMinor: 1500 }); // 67%, saves 10 DH
    const bigger = offer("big", { priceMinor: 2119, originalPriceMinor: 3999 }); // 47%, saves 18,80 DH
    const slide = selectDeal([smallButDeep, bigger]);
    expect(slide?.offer.id).toBe("big");
    expect(slide?.savingMinor).toBe(1880);
    expect(slide?.discountPercent).toBe(47);
  });
  it("ignores shallow discounts and baskets without a reference price", () => {
    const shallow = offer("shallow", { priceMinor: 9000, originalPriceMinor: 10000 });
    expect(discountPercent(shallow)).toBeLessThan(DEAL_MIN_PERCENT);
    expect(selectDeal([shallow, offer("none", { originalPriceMinor: null })])).toBeNull();
  });
});

describe("selectSurprise", () => {
  it("only takes surprise baskets, deepest discount first", () => {
    const a = offer("a", { category: "SURPRISE_BASKET", priceMinor: 1000, originalPriceMinor: 2000 });
    const b = offer("b", { category: "SURPRISE_BASKET", priceMinor: 659, originalPriceMinor: 1157 });
    const c = offer("c", { category: "SURPRISE_BASKET", priceMinor: 300, originalPriceMinor: 2000 });
    expect(selectSurprise([offer("bread"), a, b])?.offer.id).toBe("a");
    expect(selectSurprise([a, b, c])?.offer.id).toBe("c");
    expect(selectSurprise([offer("bread")])).toBeNull();
  });
});

describe("selectTour", () => {
  const trio = () => [offer("t1", { priceMinor: 1400, originalPriceMinor: 2800 }), offer("t2", { priceMinor: 2100, originalPriceMinor: 3500 }), offer("t3", { priceMinor: 1200, originalPriceMinor: 2400 })];

  it("links three different shops of one district that share a pickup window, with honest totals", () => {
    const tour = selectTour(trio(), NOW);
    expect(tour?.stops).toHaveLength(3);
    expect(tour?.totalMinor).toBe(4700);
    expect(tour?.regularMinor).toBe(8700);
    expect(tour?.savingsMinor).toBe(4000);
    expect(tour?.windowStartMs).toBe(Date.parse(at("18:00")));
    expect(tour?.windowEndMs).toBe(Date.parse(at("22:00")));
  });
  it("needs three distinct shops: one shop with three baskets is not a tour", () => {
    const same = [offer("a"), offer("b"), offer("c")].map((o) => ({ ...o, merchant: { ...o.merchant, name: "Même commerce", address: "1 rue" } }));
    expect(selectTour(same, NOW)).toBeNull();
    expect(selectTour(trio().slice(0, 2), NOW)).toBeNull();
  });
  it("needs one shared pickup window long enough to do the round", () => {
    const disjoint = [offer("a", { pickupStart: at("15:00"), pickupEnd: at("17:00") }), offer("b", { pickupStart: at("18:00"), pickupEnd: at("22:00") }), offer("c")];
    expect(selectTour(disjoint, NOW)).toBeNull();
    const nearlyClosed = [offer("a", { pickupEnd: at("19:10") }), offer("b", { pickupEnd: at("19:10") }), offer("c", { pickupEnd: at("19:10") })];
    expect(selectTour(nearlyClosed, NOW)).toBeNull(); // only 28 minutes left from 17:42Z
  });
  it("requires the same district when coordinates are unknown, and the same city always", () => {
    const [a, b, c] = trio();
    expect(selectTour([a, b, { ...c, merchant: { ...c.merchant, district: "Gauthier" } }], NOW)).toBeNull();
    expect(selectTour([a, b, { ...c, merchant: { ...c.merchant, city: "Fès" } }], NOW)).toBeNull();
    expect(selectTour([a, b, { ...c, merchant: { ...c.merchant, district: null } }], NOW)).toBeNull();
  });
  it("uses coordinates when it has them: too far apart is not a walk", () => {
    const near = [shop("a", 33.5890, -7.6350), shop("b", 33.5910, -7.6300), shop("c", 33.5950, -7.6260)];
    expect(selectTour(near, NOW)).not.toBeNull();
    const far = [shop("a", 33.5890, -7.6350), shop("b", 33.5910, -7.6300), shop("c", 33.7400, -7.3500)];
    expect(selectTour(far, NOW)).toBeNull();
  });
  it("chooses the three shops that save the most, and orders them as a short walk", () => {
    const a = shop("a", 33.5890, -7.6350, { priceMinor: 1000, originalPriceMinor: 2000 });
    const b = shop("b", 33.5950, -7.6260, { priceMinor: 1000, originalPriceMinor: 2000 });
    const c = shop("c", 33.5910, -7.6300, { priceMinor: 1000, originalPriceMinor: 2000 });
    const poor = shop("d", 33.5900, -7.6310, { priceMinor: 1990, originalPriceMinor: 2000 });
    const tour = selectTour([a, b, c, poor], NOW);
    expect(tour?.stops.map((o) => o.id).sort()).toEqual(["a", "b", "c"]);
    // a, c, b lie on a line: the middle shop must be visited in the middle.
    expect(tour?.stops[1].id).toBe("c");
  });
  it("never proposes a tour that saves nothing", () => {
    const flat = [offer("a", { originalPriceMinor: null }), offer("b", { originalPriceMinor: null }), offer("c", { originalPriceMinor: null })];
    expect(selectTour(flat, NOW)).toBeNull();
  });
});

describe("schematicPoints", () => {
  it("falls back to a readable default layout without coordinates", () => {
    const points = schematicPoints([offer("a"), offer("b"), offer("c")]);
    expect(points).toHaveLength(3);
    expect(points.every((p) => p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1)).toBe(true);
  });
  it("keeps pins apart even when two shops are next door", () => {
    const points = schematicPoints([shop("a", 33.5890, -7.6350), shop("b", 33.58901, -7.63501), shop("c", 33.5950, -7.6260)]);
    for (let i = 0; i < 3; i += 1) for (let j = i + 1; j < 3; j += 1) {
      expect(Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y)).toBeGreaterThan(0.2);
    }
    expect(points.every((p) => p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1)).toBe(true);
  });
});

describe("hour slide", () => {
  it("uses the next full hour plus one as deadline: 18:42 gives 20:00", () => {
    expect(hourDeadline(NOW)).toEqual({ startMs: Date.parse(at("18:00")), deadlineMs: Date.parse(at("20:00")) });
    expect(hourDeadline(Date.parse(at("19:00"))).deadlineMs).toBe(Date.parse(at("21:00")));
  });
  const ending = (id: string, end: string, units = 3) => offer(id, { pickupEnd: at(end), availableUnits: units });
  it("counts baskets (units) that still can be collected and end before the deadline", () => {
    const list = [ending("a", "18:30", 2), ending("b", "18:50", 3), ending("c", "19:00", 1), ending("d", "21:00", 9)];
    const slide = selectHour(list, NOW, false);
    expect(slide?.count).toBe(6);
    expect(slide?.exact).toBe(true); // a later basket exists, so nothing before the deadline can be missing from a soonest-first page
  });
  it("says so when the page might not hold every ending basket", () => {
    const list = [ending("a", "18:30", 2), ending("b", "18:50", 3)];
    expect(selectHour(list, NOW, false)?.exact).toBe(false);
    expect(selectHour(list, NOW, true)?.exact).toBe(true);
  });
  it("stays silent when there is nothing worth saying", () => {
    expect(selectHour([ending("a", "18:30", 2), ending("d", "21:00", 9)], NOW, true)).toBeNull();
  });
});

describe("buildTileSlides", () => {
  const full = () => [
    offer("t1", { priceMinor: 1400, originalPriceMinor: 2800, pickupEnd: at("19:50") }),
    offer("t2", { priceMinor: 2100, originalPriceMinor: 3500, pickupEnd: at("19:50") }),
    offer("t3", { priceMinor: 1200, originalPriceMinor: 2400, pickupEnd: at("19:50") }),
    offer("s1", { category: "SURPRISE_BASKET", priceMinor: 659, originalPriceMinor: 1157, merchant: { name: "Four", address: "9 rue", city: "Fès", district: null, pickupInstructions: null } }),
    offer("d1", { priceMinor: 2119, originalPriceMinor: 3999, merchant: { name: "Oudayas", address: "3 rue", city: "Rabat", district: null, pickupInstructions: null } }),
  ];
  it("returns the slides in the designed order", () => {
    expect(buildTileSlides(full(), NOW, { sortedByPickupEnd: true }).map((s) => s.kind)).toEqual(["tour", "surprise", "hour", "deal"]);
  });
  it("leaves the ending-soon slide out unless the page really is sorted by soonest end", () => {
    expect(buildTileSlides(full(), NOW).map((s) => s.kind)).toEqual(["tour", "surprise", "deal"]);
  });
  it("drops sold-out baskets and baskets about to close", () => {
    const list = full().map((o) => ({ ...o, availableUnits: 0 }));
    expect(buildTileSlides(list, NOW, { sortedByPickupEnd: true })).toEqual([]);
    const closing = full().map((o) => ({ ...o, pickupEnd: at("18:48") }));
    expect(buildTileSlides(closing, NOW, { sortedByPickupEnd: true })).toEqual([]);
  });
  it("returns nothing for nothing", () => {
    expect(buildTileSlides([], NOW, { sortedByPickupEnd: true })).toEqual([]);
  });
});

describe("Casablanca clock", () => {
  it("formats the time in Casablanca whatever the visitor's own zone is", () => {
    expect(formatClock(NOW, "fr")).toBe("18:42");
    expect(formatClock(NOW, "en")).toBe("18:42");
    expect(formatClock(NOW, "ar")).toMatch(/42/);
    expect(casablancaHour(NOW)).toBe(18);
  });
});
