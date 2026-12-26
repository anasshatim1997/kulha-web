import { parsePickupInstant } from "@/lib/offers/format";

export const CART_MAX_ITEMS = 5;
export const CART_STORAGE_KEY = "kulha:cart:v1";
const HOUR_MS = 3_600_000;

/** Snapshot of an offer taken when it was added. Prices are re-checked on the cart page before confirming. */
export type CartItem = {
  offerId: string;
  title: string;
  merchantName: string;
  category: string;
  imageUrl: string | null;
  priceMinor: number;
  originalPriceMinor: number | null;
  pickupStart: string;
  pickupEnd: string;
  distanceKm: number | null;
  availableUnits: number;
};

export type AddResult = { items: CartItem[]; status: "added" | "exists" | "full" };

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.offerId === "string" && v.offerId.length > 0
    && typeof v.title === "string" && typeof v.merchantName === "string" && typeof v.category === "string"
    && (v.imageUrl === null || typeof v.imageUrl === "string")
    && Number.isSafeInteger(v.priceMinor) && (v.priceMinor as number) >= 0
    && (v.originalPriceMinor === null || (Number.isSafeInteger(v.originalPriceMinor) && (v.originalPriceMinor as number) >= 0))
    && typeof v.pickupStart === "string" && typeof v.pickupEnd === "string"
    && (v.distanceKm === null || typeof v.distanceKm === "number")
    && typeof v.availableUnits === "number";
}

/** Reads a stored cart defensively: malformed JSON, wrong shapes and duplicates are dropped, never thrown. */
export function parseCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const items: CartItem[] = [];
    for (const entry of parsed) {
      if (!isCartItem(entry) || seen.has(entry.offerId)) continue;
      seen.add(entry.offerId);
      items.push(entry);
      if (items.length >= CART_MAX_ITEMS) break;
    }
    return items;
  } catch {
    return [];
  }
}

export function addToCart(items: CartItem[], item: CartItem): AddResult {
  if (items.some((entry) => entry.offerId === item.offerId)) return { items, status: "exists" };
  if (items.length >= CART_MAX_ITEMS) return { items, status: "full" };
  return { items: [...items, item], status: "added" };
}

export function removeFromCart(items: CartItem[], offerId: string): CartItem[] {
  return items.filter((entry) => entry.offerId !== offerId);
}

export type CartTotals = { totalMinor: number; regularMinor: number; savingsMinor: number };

/** The regular price falls back to the sale price when no real reference price exists, so savings are never invented. */
export function cartTotals(items: CartItem[]): CartTotals {
  let totalMinor = 0;
  let regularMinor = 0;
  for (const item of items) {
    totalMinor += item.priceMinor;
    regularMinor += item.originalPriceMinor !== null && item.originalPriceMinor > item.priceMinor ? item.originalPriceMinor : item.priceMinor;
  }
  return { totalMinor, regularMinor, savingsMinor: regularMinor - totalMinor };
}

function windowMs(item: Pick<CartItem, "pickupStart" | "pickupEnd">): { start: number; end: number } | null {
  try {
    const start = parsePickupInstant(item.pickupStart).getTime();
    const end = parsePickupInstant(item.pickupEnd).getTime();
    return Number.isFinite(start) && Number.isFinite(end) && end > start ? { start, end } : null;
  } catch {
    return null;
  }
}

/** Latest start to earliest end. Null when there is nothing to share (fewer than two items count as one window). */
export function sharedWindow(items: Pick<CartItem, "pickupStart" | "pickupEnd">[]): { start: number; end: number } | null {
  if (!items.length) return null;
  let start = -Infinity;
  let end = Infinity;
  for (const item of items) {
    const w = windowMs(item);
    if (!w) return null;
    start = Math.max(start, w.start);
    end = Math.min(end, w.end);
  }
  return end > start ? { start, end } : null;
}

export type TimelineBar = { offerId: string; left: number; width: number };
export type Timeline = {
  startMs: number;
  endMs: number;
  hours: number[];
  bars: TimelineBar[];
  shared: { left: number; width: number } | null;
  nowLeft: number | null;
};

/** Axis from the earliest start to the latest end, rounded out to whole hours. Positions are percentages. */
export function buildTimeline(items: Pick<CartItem, "offerId" | "pickupStart" | "pickupEnd">[], nowMs: number): Timeline | null {
  const windows = items.map((item) => ({ item, w: windowMs(item) }));
  if (!windows.length || windows.some((entry) => !entry.w)) return null;
  const minStart = Math.min(...windows.map((entry) => (entry.w as { start: number }).start));
  const maxEnd = Math.max(...windows.map((entry) => (entry.w as { end: number }).end));
  const startMs = Math.floor(minStart / HOUR_MS) * HOUR_MS;
  const endMs = Math.max(Math.ceil(maxEnd / HOUR_MS) * HOUR_MS, startMs + HOUR_MS);
  const span = endMs - startMs;
  const pct = (ms: number) => ((ms - startMs) / span) * 100;
  const shared = sharedWindow(items);
  const hours: number[] = [];
  for (let t = startMs; t <= endMs; t += HOUR_MS) hours.push(t);
  return {
    startMs,
    endMs,
    hours,
    bars: windows.map(({ item, w }) => ({ offerId: item.offerId, left: pct((w as { start: number }).start), width: pct((w as { end: number }).end) - pct((w as { start: number }).start) })),
    shared: shared ? { left: pct(shared.start), width: pct(shared.end) - pct(shared.start) } : null,
    nowLeft: nowMs >= startMs && nowMs <= endMs ? pct(nowMs) : null,
  };
}

export type BannerOffer = {
  id: string;
  title: string;
  category: string;
  merchantName: string;
  priceMinor: number;
  originalPriceMinor: number | null;
  availableUnits: number;
  pickupStart: string;
  pickupEnd: string;
  distanceKm: number | null;
};

/** Number of available offers whose pickup window overlaps each hour slot [hourStart, hourStart + 1h). */
export function hourCounts(offers: Pick<BannerOffer, "pickupStart" | "pickupEnd" | "availableUnits">[], hourStarts: number[]): number[] {
  return hourStarts.map((hourStart) => offers.filter((offer) => {
    if (offer.availableUnits <= 0) return false;
    const w = windowMs(offer);
    return w !== null && w.start < hourStart + HOUR_MS && w.end > hourStart;
  }).length);
}

/** Index of the busiest hour, or -1 when every hour is empty. Ties go to the earliest hour. */
export function peakIndex(counts: number[]): number {
  let best = -1;
  let bestCount = 0;
  counts.forEach((count, index) => { if (count > bestCount) { best = index; bestCount = count; } });
  return best;
}

/** Closest offer that can still be reserved. Offers without a distance are ignored. */
export function nearestOffer<T extends Pick<BannerOffer, "distanceKm" | "availableUnits">>(offers: T[]): T | null {
  let best: T | null = null;
  for (const offer of offers) {
    if (offer.availableUnits <= 0 || offer.distanceKm === null || !Number.isFinite(offer.distanceKm) || offer.distanceKm < 0) continue;
    if (best === null || (offer.distanceKm as number) < (best.distanceKm as number)) best = offer;
  }
  return best;
}

/** About 12 minutes per kilometre on foot. Always shown with an approximate sign. */
export function walkingMinutes(distanceKm: number): number {
  return Math.max(1, Math.round(distanceKm * 12));
}

export function endingSoonest<T extends Pick<BannerOffer, "pickupEnd" | "availableUnits">>(offers: T[], limit: number, nowMs: number): T[] {
  return offers
    .filter((offer) => offer.availableUnits > 0 && Number.isFinite(Date.parse(offer.pickupEnd)) && Date.parse(offer.pickupEnd) > nowMs)
    .sort((a, b) => Date.parse(a.pickupEnd) - Date.parse(b.pickupEnd))
    .slice(0, limit);
}
