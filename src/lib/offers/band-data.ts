import type { SiteLocale } from "@/lib/i18n/site-copy";
import type { PublicOffer } from "@/lib/offers/public-api";
import { pickupHourMetrics, type HourMetric } from "@/lib/offers/banner-metrics";
import { casablancaLocalToUtc, casablancaTimeZone, utcToCasablancaLocal } from "@/lib/time/casablanca";
import { formatCountdown } from "@/lib/reservations/pickup-phase";

/**
 * Everything the recommendation banner shows, computed from REAL baskets only:
 * hours (how many baskets can be collected each hour), categories (how many per kind) and the "ending soon" ticker.
 * Pure on purpose: the page loads the offers, this turns them into numbers.
 */

/** Same order as the design: Boulangerie, Plats, Épicerie, Fruits, Boissons, Surprise. */
export const BAND_CATEGORIES = ["BREAD_PASTRY", "PREPARED_MEALS", "GROCERIES", "FRUIT_VEG", "DRINKS", "SURPRISE_BASKET"] as const;
export type BandCategory = (typeof BAND_CATEGORIES)[number];

export const ENDING_WINDOW_MS = 3 * 60 * 60_000;
export const ENDING_CARDS = 4;
export const TICKER_ITEMS = 6;

export type BandHour = HourMetric & { href: string };
export type BandCategoryEntry = { category: BandCategory; count: number; href: string };
export type BandTickerItem = { id: string; merchantName: string; priceMinor: number; remaining: string; href: string };

export type BandData = {
  /** "evening" from 18:00 Casablanca time, "day" before. Drives "Bonjour / Bonsoir" and "aujourd'hui / ce soir". */
  part: "day" | "evening";
  total: number;
  hours: BandHour[];
  peakHour: number | null;
  categories: BandCategoryEntry[];
  ticker: BandTickerItem[];
};

export type BuildBandInput = {
  offers: readonly PublicOffer[];
  /** Total baskets for the window, as reported by the API (may exceed offers.length). */
  total: number;
  now: Date;
  /** Window the list was loaded with, e.g. now to the end of today. */
  window: { from: string; to: string };
  /** Exact per-category counts when the list was truncated; otherwise counted from `offers`. */
  categoryCounts?: Partial<Record<BandCategory, number>>;
  /** "/offers", "/en/offers"… */
  base: string;
  locale: SiteLocale;
};

const RESULTS_ANCHOR = "#kulha-offers-results";

export function pickupHref(base: string, params: Record<string, string>): string {
  const query = new URLSearchParams({ ...params, sort: "pickup_end", page: "0" });
  return `${base}?${query.toString()}${RESULTS_ANCHOR}`;
}

export function casablancaHour(now: Date): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: casablancaTimeZone(now), hour: "2-digit", hourCycle: "h23" }).format(now));
}

function hourWindowUtc(localDate: string, hour: number): { from: string; to: string } {
  const pad = (value: number) => String(value).padStart(2, "0");
  const from = casablancaLocalToUtc(`${localDate}T${pad(hour)}:00`);
  if (hour < 23) return { from, to: casablancaLocalToUtc(`${localDate}T${pad(hour + 1)}:00`) };
  const next = new Date(`${localDate}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return { from, to: casablancaLocalToUtc(`${next.toISOString().slice(0, 10)}T00:00`) };
}

function stillOpen(offer: PublicOffer, nowMs: number): boolean {
  return offer.availableUnits > 0 && Date.parse(offer.pickupEnd) > nowMs;
}

/** Soonest-closing baskets first. Used by the ticker and by the "Se termine bientôt" section. */
export function endingSoon(offers: readonly PublicOffer[], now: Date, limit: number): PublicOffer[] {
  const nowMs = now.getTime();
  return offers
    .filter((offer) => stillOpen(offer, nowMs) && Date.parse(offer.pickupEnd) - nowMs <= ENDING_WINDOW_MS)
    .sort((a, b) => Date.parse(a.pickupEnd) - Date.parse(b.pickupEnd))
    .slice(0, limit);
}

export function buildBandData(input: BuildBandInput): BandData | null {
  const { offers, total, now, window, base, locale } = input;
  const nowMs = now.getTime();
  const open = offers.filter((offer) => stillOpen(offer, nowMs));
  if (total <= 0 || open.length === 0) return null;

  const localDate = utcToCasablancaLocal(now.toISOString()).slice(0, 10);
  const hours: BandHour[] = pickupHourMetrics([...open], now).map((metric) => {
    const range = hourWindowUtc(localDate, metric.hour);
    return { ...metric, href: pickupHref(base, { pickupFrom: range.from, pickupTo: range.to }) };
  });
  const peak = hours.find((hour) => hour.isBusiest && hour.count > 0);

  const counted = new Map<string, number>();
  for (const offer of open) counted.set(offer.category, (counted.get(offer.category) ?? 0) + 1);
  const categories: BandCategoryEntry[] = BAND_CATEGORIES
    .map((category) => ({
      category,
      count: input.categoryCounts?.[category] ?? counted.get(category) ?? 0,
      href: pickupHref(base, { category, pickupFrom: window.from, pickupTo: window.to }),
    }))
    .filter((entry) => entry.count > 0);

  const ticker = endingSoon(open, now, TICKER_ITEMS).map((offer) => ({
    id: offer.id,
    merchantName: offer.merchant.name,
    priceMinor: offer.priceMinor,
    remaining: formatCountdown(Date.parse(offer.pickupEnd) - nowMs, locale),
    href: `${base}/${offer.id}`,
  }));

  return {
    part: casablancaHour(now) >= 18 ? "evening" : "day",
    total,
    hours,
    peakHour: peak ? peak.hour : null,
    categories,
    ticker,
  };
}

/** Bar height as a 0..1 share of the busiest hour (the CSS scales it, so desktop and phone differ). */
export function barShare(count: number, hours: readonly { count: number }[]): number {
  const max = Math.max(0, ...hours.map((hour) => hour.count));
  return max > 0 ? count / max : 0;
}

/** 80 m per minute, rounded up, never below one minute. */
export function walkingMinutes(distanceKm: number): number {
  return Math.max(1, Math.round((distanceKm * 1000) / 80));
}

const TAGS: Record<SiteLocale, string> = { fr: "fr-MA", en: "en-MA", ar: "ar-MA" };

/** "Aujourd'hui 19:00 – 21:00" pieces for the reservation ticket, in Casablanca time. */
export function pickupDayTime(startMs: number, endMs: number, nowMs: number, locale: SiteLocale): { day: "today" | "tomorrow" | string; time: string } {
  const dateKey = (ms: number) => new Intl.DateTimeFormat("en-CA", { timeZone: casablancaTimeZone(ms), year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
  const clock = (ms: number) => new Intl.DateTimeFormat(TAGS[locale], { timeZone: casablancaTimeZone(ms), hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(ms));
  const time = `${clock(startMs)} – ${clock(endMs)}`;
  const startKey = dateKey(startMs);
  if (startKey === dateKey(nowMs)) return { day: "today", time };
  if (startKey === dateKey(nowMs + 24 * 60 * 60_000)) return { day: "tomorrow", time };
  return { day: new Intl.DateTimeFormat(TAGS[locale], { timeZone: casablancaTimeZone(startMs), day: "numeric", month: "short" }).format(new Date(startMs)), time };
}
