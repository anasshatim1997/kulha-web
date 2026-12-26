import { describe, expect, it } from "vitest";
import { nearestAvailableOffer, pickupHourMetrics, sharedPickupWindow } from "@/lib/offers/banner-metrics";
import type { PublicOffer } from "@/lib/offers/public-api";

const offer = (id: string, pickupStart: string, pickupEnd: string, distanceKm: number | null, availableUnits = 2): PublicOffer => ({
  id,
  title: id,
  category: "BREAD_PASTRY",
  priceMinor: 1000,
  originalPriceMinor: null,
  quantityTotal: 3,
  availableUnits,
  pickupStart,
  pickupEnd,
  distanceKm,
  merchant: { name: id, address: "A", city: "Casablanca", district: null, pickupInstructions: null },
});

describe("offer banner metrics", () => {
  it("counts available offers whose pickup window covers each hour", () => {
    const offers = [
      offer("a", "2030-11-10T17:20:00Z", "2030-11-10T19:00:00Z", 1),
      offer("b", "2030-11-10T18:00:00Z", "2030-11-10T20:30:00Z", 2),
      offer("c", "2030-11-10T18:00:00Z", "2030-11-10T20:30:00Z", 3, 0),
    ];
    const metrics = pickupHourMetrics(offers, new Date("2030-11-10T17:30:00Z"));
    expect(metrics.find((item) => item.hour === 17)?.count).toBe(2);
    expect(metrics.find((item) => item.hour === 18)?.count).toBe(2);
    expect(metrics.find((item) => item.hour === 20)?.count).toBe(1);
  });

  it("does not label an empty hourly series as a busiest hour", () => {
    const metrics = pickupHourMetrics([], new Date("2030-11-10T16:30:00Z"));
    expect(metrics.every((item) => item.count === 0 && !item.isBusiest)).toBe(true);
  });

  it("selects the nearest available offer with a real distance and a live pickup window", () => {
    const offers = [
      offer("sold", "2030-11-10T17:00:00Z", "2030-11-10T19:00:00Z", 0.1, 0),
      offer("unknown", "2030-11-10T17:00:00Z", "2030-11-10T19:00:00Z", null),
      offer("near", "2030-11-10T17:00:00Z", "2030-11-10T19:00:00Z", 0.7),
      offer("far", "2030-11-10T17:00:00Z", "2030-11-10T19:00:00Z", 2),
      offer("expired", "2025-11-10T17:00:00Z", "2025-11-10T19:00:00Z", 0.01),
    ];
    expect(nearestAvailableOffer(offers, Date.parse("2026-12-11T12:00:00Z"))?.id).toBe("near");
  });

  it("returns only a real overlapping pickup window", () => {
    expect(sharedPickupWindow([
      { pickupStart: "2030-11-10T18:00:00Z", pickupEnd: "2030-11-10T21:00:00Z" },
      { pickupStart: "2030-11-10T19:00:00Z", pickupEnd: "2030-11-10T20:00:00Z" },
    ])).toEqual({ start: "2030-11-10T19:00:00.000Z", end: "2030-11-10T20:00:00.000Z" });
    expect(sharedPickupWindow([
      { pickupStart: "2030-11-10T18:00:00Z", pickupEnd: "2030-11-10T19:00:00Z" },
      { pickupStart: "2030-11-10T19:00:00Z", pickupEnd: "2030-11-10T20:00:00Z" },
    ])).toBeNull();
  });
});
