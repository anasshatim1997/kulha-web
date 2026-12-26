import { casablancaTimeZone } from "@/lib/time/casablanca";
import { parsePickupInstant } from "@/lib/offers/format";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import type { PublicOffer } from "@/lib/offers/public-api";

/**
 * Decides what the marketplace feature tile can honestly say right now.
 * Every slide is built from real offers: when the data does not support a slide, that slide is not offered.
 * Pure functions only, so the rules are unit-tested without a browser.
 */

const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;

/** Shops in one "tournée". */
export const TOUR_STOPS = 3;
/** A tour is only offered when all its baskets can be collected during one shared window at least this long. */
export const TOUR_MIN_SHARED_MS = 45 * MINUTE_MS;
/** Farthest two shops of a tour may be apart when coordinates are known. */
export const TOUR_MAX_SPREAD_KM = 6;
/** "Ça part vite" needs enough baskets to be worth saying. */
export const HOUR_MIN_BASKETS = 4;
/** A "bon plan" must be a real discount, not a rounding error. */
export const DEAL_MIN_PERCENT = 15;
/** Baskets whose window closes within this delay are not worth promoting. */
const CLOSING_BUFFER_MS = 10 * MINUTE_MS;

export type SchematicPoint = { x: number; y: number };

export type TourSlide = {
  kind: "tour";
  /** Visiting order. */
  stops: PublicOffer[];
  /** Schematic positions (0..1, y down) in the same order as `stops`. Relative geometry only, not to scale. */
  points: SchematicPoint[];
  windowStartMs: number;
  windowEndMs: number;
  totalMinor: number;
  regularMinor: number;
  savingsMinor: number;
};
export type SurpriseSlide = { kind: "surprise"; offer: PublicOffer; discountPercent: number | null };
export type HourSlide = {
  kind: "hour";
  startMs: number;
  deadlineMs: number;
  /** Baskets (units) that can still be collected and whose window ends before the deadline. */
  count: number;
  /** False when the list we hold may not contain every basket ending before the deadline ("37+"). */
  exact: boolean;
};
export type DealSlide = { kind: "deal"; offer: PublicOffer; savingMinor: number; discountPercent: number };
export type TileSlide = TourSlide | SurpriseSlide | HourSlide | DealSlide;
export type TileSlideKind = TileSlide["kind"];

type Window = { start: number; end: number };
type Coord = { lat: number; lng: number };

function pickupWindow(offer: PublicOffer): Window | null {
  try {
    const start = parsePickupInstant(offer.pickupStart).getTime();
    const end = parsePickupInstant(offer.pickupEnd).getTime();
    return Number.isFinite(start) && Number.isFinite(end) && end > start ? { start, end } : null;
  } catch {
    return null;
  }
}

export function hasReferencePrice(offer: PublicOffer): boolean {
  return Number.isSafeInteger(offer.priceMinor) && offer.priceMinor > 0
    && Number.isSafeInteger(offer.originalPriceMinor) && (offer.originalPriceMinor as number) > offer.priceMinor;
}

/** Same rounding as the basket cards (floor), so the tile never shows a bigger discount than the card below it. */
export function discountPercent(offer: PublicOffer): number | null {
  if (!hasReferencePrice(offer)) return null;
  const original = offer.originalPriceMinor as number;
  return Math.floor(((original - offer.priceMinor) / original) * 100);
}

export function savingMinor(offer: PublicOffer): number {
  return hasReferencePrice(offer) ? (offer.originalPriceMinor as number) - offer.priceMinor : 0;
}

function isOpen(offer: PublicOffer, nowMs: number): boolean {
  const window = pickupWindow(offer);
  return offer.availableUnits > 0 && window !== null && window.end - nowMs > CLOSING_BUFFER_MS;
}

function coordsOf(offer: PublicOffer): Coord | null {
  const { latitude, longitude } = offer.merchant;
  if (typeof latitude !== "number" || typeof longitude !== "number") return null;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || (latitude === 0 && longitude === 0)) return null;
  return { lat: latitude, lng: longitude };
}

function distanceKm(a: Coord, b: Coord): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 12_742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

const norm = (value: string | null | undefined) => (value ?? "").trim().toLocaleLowerCase("fr");
const shopKey = (offer: PublicOffer) => `${norm(offer.merchant.name)}|${norm(offer.merchant.address)}`;

function byBestDeal(a: PublicOffer, b: PublicOffer): number {
  return savingMinor(b) - savingMinor(a)
    || (pickupWindow(a)?.end ?? 0) - (pickupWindow(b)?.end ?? 0)
    || a.id.localeCompare(b.id);
}

function sharedWindow(offers: PublicOffer[]): Window | null {
  let start = -Infinity;
  let end = Infinity;
  for (const offer of offers) {
    const window = pickupWindow(offer);
    if (!window) return null;
    start = Math.max(start, window.start);
    end = Math.min(end, window.end);
  }
  return end > start ? { start, end } : null;
}

function spreadKm(coords: Coord[]): number {
  let max = 0;
  for (let i = 0; i < coords.length; i += 1) for (let j = i + 1; j < coords.length; j += 1) max = Math.max(max, distanceKm(coords[i], coords[j]));
  return max;
}

/** Straight-line length of the walk through the stops in visiting order, in km. Null when any shop has no known position. */
export function tourRouteKm(stops: readonly PublicOffer[]): number | null {
  const coords = stops.map(coordsOf);
  if (coords.length < 2 || !coords.every((c): c is Coord => c !== null)) return null;
  let total = 0;
  for (let i = 1; i < coords.length; i += 1) total += distanceKm(coords[i - 1], coords[i]);
  return total;
}

/** Same city, and close enough: by coordinates when every shop has them, otherwise by identical district. */
function sameArea(combo: PublicOffer[]): { ok: boolean; spread: number } {
  const city = norm(combo[0].merchant.city);
  if (!city || combo.some((offer) => norm(offer.merchant.city) !== city)) return { ok: false, spread: 0 };
  const coords = combo.map(coordsOf);
  if (coords.every((c): c is Coord => c !== null)) {
    const spread = spreadKm(coords);
    return { ok: spread <= TOUR_MAX_SPREAD_KM, spread };
  }
  const district = norm(combo[0].merchant.district);
  return { ok: Boolean(district) && combo.every((offer) => norm(offer.merchant.district) === district), spread: 0 };
}

function totalsOf(offers: PublicOffer[]) {
  let totalMinor = 0;
  let regularMinor = 0;
  for (const offer of offers) {
    totalMinor += offer.priceMinor;
    regularMinor += hasReferencePrice(offer) ? (offer.originalPriceMinor as number) : offer.priceMinor;
  }
  return { totalMinor, regularMinor, savingsMinor: regularMinor - totalMinor };
}

const PERMUTATIONS: ReadonlyArray<readonly [number, number, number]> = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

/** Shortest walk through the three shops when we know where they are, otherwise the order their windows close. */
function visitOrder(combo: PublicOffer[]): PublicOffer[] {
  const coords = combo.map(coordsOf);
  if (coords.every((c): c is Coord => c !== null)) {
    let best = PERMUTATIONS[0];
    let bestLength = Infinity;
    for (const order of PERMUTATIONS) {
      const length = distanceKm(coords[order[0]] as Coord, coords[order[1]] as Coord) + distanceKm(coords[order[1]] as Coord, coords[order[2]] as Coord);
      if (length < bestLength - 1e-9) { best = order; bestLength = length; }
    }
    return best.map((i) => combo[i]);
  }
  return [...combo].sort((a, b) => (pickupWindow(a)?.end ?? 0) - (pickupWindow(b)?.end ?? 0) || a.merchant.name.localeCompare(b.merchant.name));
}

const DEFAULT_POINTS: SchematicPoint[] = [{ x: 0.1, y: 0.82 }, { x: 0.52, y: 0.5 }, { x: 0.78, y: 0.14 }];
const MIN_POINT_GAP = 0.3;

/** Real relative positions when known, nudged apart so two pins never sit on top of each other. */
export function schematicPoints(stops: PublicOffer[]): SchematicPoint[] {
  const coords = stops.map(coordsOf);
  if (!coords.every((c): c is Coord => c !== null)) return DEFAULT_POINTS.map((p) => ({ ...p }));
  const lat0 = coords.reduce((sum, c) => sum + c.lat, 0) / coords.length;
  const k = Math.cos((lat0 * Math.PI) / 180);
  const xs = coords.map((c) => c.lng * k);
  const ys = coords.map((c) => -c.lat);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX;
  const spanY = Math.max(...ys) - minY;
  const span = Math.max(spanX, spanY);
  if (!(span > 1e-4)) return DEFAULT_POINTS.map((p) => ({ ...p }));
  const points = xs.map((x, i) => ({ x: (x - minX + (span - spanX) / 2) / span, y: (ys[i] - minY + (span - spanY) / 2) / span }));
  for (let iteration = 0; iteration < 16; iteration += 1) {
    for (let i = 0; i < points.length; i += 1) {
      for (let j = i + 1; j < points.length; j += 1) {
        const dx = points[j].x - points[i].x;
        const dy = points[j].y - points[i].y;
        const gap = Math.hypot(dx, dy);
        if (gap >= MIN_POINT_GAP) continue;
        const ux = gap > 1e-6 ? dx / gap : 1;
        const uy = gap > 1e-6 ? dy / gap : 0;
        const push = (MIN_POINT_GAP - gap) / 2;
        points[i].x -= ux * push; points[i].y -= uy * push;
        points[j].x += ux * push; points[j].y += uy * push;
      }
    }
    for (const p of points) { p.x = Math.min(1, Math.max(0, p.x)); p.y = Math.min(1, Math.max(0, p.y)); }
  }
  return points;
}

export function selectTour(open: PublicOffer[], nowMs: number): TourSlide | null {
  // One basket per shop (its best deal): a tour visits three different shops.
  const perShop = new Map<string, PublicOffer>();
  for (const offer of open) {
    const key = shopKey(offer);
    const current = perShop.get(key);
    if (!current || byBestDeal(offer, current) < 0) perShop.set(key, offer);
  }
  const shops = [...perShop.values()].sort((a, b) => a.id.localeCompare(b.id));

  let best: { combo: PublicOffer[]; savings: number; spread: number; shared: Window } | null = null;
  for (let i = 0; i < shops.length; i += 1) {
    for (let j = i + 1; j < shops.length; j += 1) {
      for (let k = j + 1; k < shops.length; k += 1) {
        const combo = [shops[i], shops[j], shops[k]];
        const area = sameArea(combo);
        if (!area.ok) continue;
        const shared = sharedWindow(combo);
        if (!shared || shared.end - Math.max(shared.start, nowMs) < TOUR_MIN_SHARED_MS) continue;
        const { savingsMinor } = totalsOf(combo);
        if (savingsMinor <= 0) continue;
        if (!best || savingsMinor > best.savings || (savingsMinor === best.savings && area.spread < best.spread - 1e-9)) {
          best = { combo, savings: savingsMinor, spread: area.spread, shared };
        }
      }
    }
  }
  if (!best) return null;
  const stops = visitOrder(best.combo);
  return { kind: "tour", stops, points: schematicPoints(stops), windowStartMs: best.shared.start, windowEndMs: best.shared.end, ...totalsOf(stops) };
}

export function selectSurprise(open: PublicOffer[]): SurpriseSlide | null {
  const pool = open.filter((offer) => offer.category === "SURPRISE_BASKET");
  if (!pool.length) return null;
  const [offer] = [...pool].sort((a, b) => (discountPercent(b) ?? -1) - (discountPercent(a) ?? -1)
    || (pickupWindow(a)?.end ?? 0) - (pickupWindow(b)?.end ?? 0) || a.id.localeCompare(b.id));
  return { kind: "surprise", offer, discountPercent: discountPercent(offer) };
}

/** Next full hour plus one: 18:42 gives 20:00, so the bar always spans one to two hours. */
export function hourDeadline(nowMs: number): { startMs: number; deadlineMs: number } {
  const deadlineMs = (Math.floor(nowMs / HOUR_MS) + 2) * HOUR_MS;
  return { startMs: deadlineMs - 2 * HOUR_MS, deadlineMs };
}

export function selectHour(open: PublicOffer[], nowMs: number, complete: boolean): HourSlide | null {
  const { startMs, deadlineMs } = hourDeadline(nowMs);
  let count = 0;
  let laterExists = false;
  for (const offer of open) {
    const window = pickupWindow(offer);
    if (!window) continue;
    if (window.end <= deadlineMs) count += offer.availableUnits;
    else laterExists = true;
  }
  if (count < HOUR_MIN_BASKETS) return null;
  return { kind: "hour", startMs, deadlineMs, count, exact: complete || laterExists };
}

export function selectDeal(open: PublicOffer[]): DealSlide | null {
  const pool = open.filter((offer) => (discountPercent(offer) ?? 0) >= DEAL_MIN_PERCENT);
  if (!pool.length) return null;
  const [offer] = [...pool].sort((a, b) => byBestDeal(a, b));
  return { kind: "deal", offer, savingMinor: savingMinor(offer), discountPercent: discountPercent(offer) as number };
}

export type BuildOptions = {
  /** The offers are the first page sorted by soonest pickup end (the default). Required for an honest "ending soon" count. */
  sortedByPickupEnd?: boolean;
  /** The offers are every available basket, not just the first page. */
  complete?: boolean;
};

export function buildTileSlides(offers: readonly PublicOffer[], nowMs: number, options: BuildOptions = {}): TileSlide[] {
  const open = offers.filter((offer) => isOpen(offer, nowMs));
  const slides: Array<TileSlide | null> = [
    selectTour(open, nowMs),
    selectSurprise(open),
    options.sortedByPickupEnd ? selectHour(open, nowMs, Boolean(options.complete)) : null,
    selectDeal(open),
  ];
  return slides.filter((slide): slide is TileSlide => slide !== null);
}

const localeTag: Record<SiteLocale, string> = { fr: "fr-MA", en: "en-MA", ar: "ar-MA" };

/** "18:42" in Casablanca time, whatever the visitor's own time zone is. */
export function formatClock(ms: number, locale: SiteLocale): string {
  return new Intl.DateTimeFormat(localeTag[locale], { timeZone: casablancaTimeZone(ms), hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(ms));
}

/** 0-23, Casablanca wall clock. */
export function casablancaHour(ms: number): number {
  const part = new Intl.DateTimeFormat("en-GB", { timeZone: casablancaTimeZone(ms), hour: "numeric", hourCycle: "h23" }).formatToParts(new Date(ms)).find((p) => p.type === "hour");
  return Number(part?.value ?? 0);
}
