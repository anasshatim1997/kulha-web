import type { PublicOffer } from "@/lib/offers/public-api";
import { casablancaLocalToUtc, casablancaTimeZone, utcToCasablancaLocal } from "@/lib/time/casablanca";

export const BANNER_HOURS = [17, 18, 19, 20, 21, 22, 23] as const;

export type HourMetric = { hour: number; count: number; isCurrent: boolean; isBusiest: boolean };

export function currentCasablancaHour(now = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: casablancaTimeZone(now), hour: "2-digit", hourCycle: "h23" }).format(now));
}

export function pickupHourMetrics(offers: PublicOffer[], now = new Date()): HourMetric[] {
  const localDate = utcToCasablancaLocal(now.toISOString()).slice(0, 10);
  const currentHour = currentCasablancaHour(now);
  const nextDate = new Date(`${localDate}T00:00:00Z`);
  nextDate.setUTCDate(nextDate.getUTCDate() + 1);
  const nextLocalDate = nextDate.toISOString().slice(0, 10);
  const metrics = BANNER_HOURS.map((hour) => {
    const start = Date.parse(casablancaLocalToUtc(`${localDate}T${String(hour).padStart(2, "0")}:00`));
    const end = Date.parse(hour === 23
      ? casablancaLocalToUtc(`${nextLocalDate}T00:00`)
      : casablancaLocalToUtc(`${localDate}T${String(hour + 1).padStart(2, "0")}:00`));
    const count = offers.filter((offer) => offer.availableUnits > 0
      && Date.parse(offer.pickupStart) <= end
      && Date.parse(offer.pickupEnd) >= start).length;
    return { hour, count, isCurrent: hour === currentHour, isBusiest: false };
  });
  const busiestCount = Math.max(0, ...metrics.map((metric) => metric.count));
  let busiestAssigned = false;
  return metrics.map((metric) => {
    const isBusiest = !busiestAssigned && busiestCount > 0 && metric.count === busiestCount;
    if (isBusiest) busiestAssigned = true;
    return { ...metric, isBusiest };
  });
}

export function nearestAvailableOffer(offers: PublicOffer[], now = Date.now()): PublicOffer | null {
  return offers
    .filter((offer) => offer.availableUnits > 0 && Date.parse(offer.pickupEnd) > now && typeof offer.distanceKm === "number" && Number.isFinite(offer.distanceKm) && offer.distanceKm >= 0)
    .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))[0] ?? null;
}

export function sharedPickupWindow(items: Array<{ pickupStart: string; pickupEnd: string }>): { start: string; end: string } | null {
  if (items.length < 2) return null;
  const starts = items.map((item) => Date.parse(item.pickupStart));
  const ends = items.map((item) => Date.parse(item.pickupEnd));
  if (starts.some((value) => !Number.isFinite(value)) || ends.some((value) => !Number.isFinite(value))) return null;
  const start = Math.max(...starts);
  const end = Math.min(...ends);
  return start < end ? { start: new Date(start).toISOString(), end: new Date(end).toISOString() } : null;
}
