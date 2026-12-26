import { describe, expect, it } from "vitest";
import {
  activeReservations, countdownTickMs, formatCountdown, isWithinStripHorizon, msToBoundary, pickupInstants, pickupPhase, STRIP_HORIZON_MS,
} from "@/lib/reservations/pickup-phase";
import type { Reservation } from "@/lib/reservations/types";

const HOUR = 3_600_000;
const MINUTE = 60_000;

function reservation(overrides: Partial<Reservation> = {}): Reservation {
  return {
    reference: "KUL-1", offerId: "o1", offerTitle: "Panier", offerCategory: "SURPRISE_BASKET", merchantId: "m1", merchantName: "Boulangerie Tangerine",
    merchantAddress: "12 rue du Marché", merchantCity: "Casablanca", merchantPickupInstructions: null,
    pickupStart: "2030-01-01T10:00:00Z", pickupEnd: "2030-01-01T13:00:00Z", pickupCode: "A1B2C3", pickupQrPayload: null,
    quantity: 1, unitPriceMinor: 2500, totalPriceMinor: 2500, currency: "MAD", status: "CONFIRMED", statusLabel: "Confirmed",
    classification: "UPCOMING", canCancel: true, pickupInstructions: "", createdAt: "2029-12-31T10:00:00Z", ...overrides,
  };
}

describe("formatCountdown", () => {
  it("never groups digits: the old banner showed 9.239h for 9,239 whole hours", () => {
    const text = formatCountdown(9239 * HOUR + 36 * MINUTE, "fr");
    expect(text).toBe("384 j 23 h");
    expect(text).not.toMatch(/[.,]/);
  });

  it("uses whole units and shrinks as the pickup gets closer", () => {
    expect(formatCountdown(2 * 24 * HOUR + 5 * HOUR + 59 * MINUTE, "fr")).toBe("2 j 5 h");
    expect(formatCountdown(2 * 24 * HOUR, "en")).toBe("2 d");
    expect(formatCountdown(3 * HOUR + 20 * MINUTE + 59_000, "fr")).toBe("3 h 20 min");
    expect(formatCountdown(3 * HOUR + 5 * MINUTE, "en")).toBe("3 h 05 min");
    expect(formatCountdown(25 * MINUTE + 40_000, "fr")).toBe("25 min");
    expect(formatCountdown(4 * MINUTE + 9_000, "fr")).toBe("4:09");
    expect(formatCountdown(-5000, "fr")).toBe("0:00");
  });

  it("keeps Arabic units", () => {
    const text = formatCountdown(3 * HOUR + 20 * MINUTE, "ar");
    expect(text).toContain("س");
    expect(text).toContain("د");
  });
});

describe("pickupPhase", () => {
  const instants = { start: 10 * HOUR, end: 13 * HOUR };
  it("walks upcoming, open, closing and ended", () => {
    expect(pickupPhase(9 * HOUR, instants)).toBe("upcoming");
    expect(pickupPhase(10 * HOUR, instants)).toBe("open");
    expect(pickupPhase(12 * HOUR, instants)).toBe("open");
    expect(pickupPhase(13 * HOUR - 30 * MINUTE, instants)).toBe("closing");
    expect(pickupPhase(13 * HOUR, instants)).toBe("ended");
  });

  it("counts down to the opening first, then to the closing", () => {
    expect(msToBoundary(9 * HOUR, instants, "upcoming")).toBe(HOUR);
    expect(msToBoundary(11 * HOUR, instants, "open")).toBe(2 * HOUR);
    expect(msToBoundary(14 * HOUR, instants, "ended")).toBe(0);
  });

  it("only shows the strip inside the 48 h horizon", () => {
    expect(isWithinStripHorizon(0, { start: STRIP_HORIZON_MS, end: STRIP_HORIZON_MS + HOUR })).toBe(true);
    expect(isWithinStripHorizon(0, { start: STRIP_HORIZON_MS + 1, end: STRIP_HORIZON_MS + HOUR })).toBe(false);
  });
});

describe("activeReservations", () => {
  const now = Date.parse("2030-01-01T09:00:00Z");

  it("keeps live, unfinished pickups and puts the one closing first", () => {
    const later = reservation({ reference: "later", pickupStart: "2030-01-01T18:00:00Z", pickupEnd: "2030-01-01T20:00:00Z" });
    const sooner = reservation({ reference: "sooner" });
    expect(activeReservations([later, sooner], now).map((entry) => entry.reservation.reference)).toEqual(["sooner", "later"]);
  });

  it("drops cancelled, expired, completed, past and over reservations", () => {
    const items = [
      reservation({ reference: "cancelled", status: "CANCELLED" }),
      reservation({ reference: "expired", status: "EXPIRED" }),
      reservation({ reference: "done", status: "COMPLETED" }),
      reservation({ reference: "past", classification: "PAST" }),
      reservation({ reference: "over", pickupEnd: "2030-01-01T08:00:00Z", pickupStart: "2030-01-01T07:00:00Z" }),
      reservation({ reference: "pending", status: "PENDING" }),
    ];
    expect(activeReservations(items, now).map((entry) => entry.reservation.reference)).toEqual(["pending"]);
  });

  it("skips reservations with unreadable dates instead of throwing", () => {
    expect(pickupInstants({ pickupStart: "nope", pickupEnd: "also nope" })).toBeNull();
    expect(activeReservations([reservation({ pickupStart: "nope" })], now)).toEqual([]);
  });
});

describe("countdownTickMs", () => {
  it("ticks each second only while seconds are on screen", () => {
    expect(countdownTickMs(10 * MINUTE)).toBe(15_000);
    expect(countdownTickMs(5 * MINUTE)).toBe(1000);
    expect(countdownTickMs(30_000)).toBe(1000);
  });
});
