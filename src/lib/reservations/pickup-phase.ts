import type { SiteLocale } from "@/lib/i18n/site-copy";
import type { Reservation } from "@/lib/reservations/types";
import { parsePickupInstant } from "@/lib/offers/format";

/**
 * Pure pickup-window logic shared by the offers strip and the header badge.
 * Nothing here touches the clock: callers pass `now`, so it is easy to test and SSR-safe.
 */

export type PickupPhase = "upcoming" | "open" | "closing" | "ended";

/** The last stretch of the window, the only moment that earns an urgent tone. */
export const CLOSING_WINDOW_MS = 30 * 60_000;
/** The strip only appears for pickups starting within this horizon; later ones stay in "Mes réservations". */
export const STRIP_HORIZON_MS = 48 * 60 * 60_000;

export type PickupInstants = { start: number; end: number };
export type ActiveReservation = { reservation: Reservation; instants: PickupInstants };

export function pickupInstants(value: Pick<Reservation, "pickupStart" | "pickupEnd">): PickupInstants | null {
  try {
    const start = parsePickupInstant(value.pickupStart).getTime();
    const end = parsePickupInstant(value.pickupEnd).getTime();
    return Number.isFinite(start) && Number.isFinite(end) && end > start ? { start, end } : null;
  } catch {
    return null;
  }
}

export function pickupPhase(now: number, { start, end }: PickupInstants): PickupPhase {
  if (now >= end) return "ended";
  if (now < start) return "upcoming";
  return end - now <= CLOSING_WINDOW_MS ? "closing" : "open";
}

/** Milliseconds to the boundary that matters: the opening while waiting, the closing once it is open. */
export function msToBoundary(now: number, instants: PickupInstants, phase: PickupPhase): number {
  return Math.max(0, (phase === "upcoming" ? instants.start : instants.end) - now);
}

export function isWithinStripHorizon(now: number, { start }: PickupInstants): boolean {
  return start - now <= STRIP_HORIZON_MS;
}

function isLive(reservation: Reservation): boolean {
  return reservation.classification === "UPCOMING" && (reservation.status === "PENDING" || reservation.status === "CONFIRMED");
}

/** Reservations still waiting to be collected, most pressing (earliest closing) first. */
export function activeReservations(items: readonly Reservation[], now: number): ActiveReservation[] {
  return items
    .flatMap((reservation) => {
      if (!isLive(reservation)) return [];
      const instants = pickupInstants(reservation);
      return instants && now < instants.end ? [{ reservation, instants }] : [];
    })
    .sort((a, b) => a.instants.end - b.instants.end || a.instants.start - b.instants.start);
}

const UNITS: Record<SiteLocale, { d: string; h: string; m: string }> = {
  fr: { d: "j", h: "h", m: "min" },
  en: { d: "d", h: "h", m: "min" },
  ar: { d: "ي", h: "س", m: "د" },
};
const TAGS: Record<SiteLocale, string> = { fr: "fr-MA", en: "en-MA", ar: "ar-MA" };

const formatters = new Map<string, Intl.NumberFormat>();
function numberFormat(locale: SiteLocale, minimumIntegerDigits: number): Intl.NumberFormat {
  const key = `${locale}:${minimumIntegerDigits}`;
  let format = formatters.get(key);
  if (!format) {
    // useGrouping:false is the fix for "9.239h": a locale thousands separator made a plain hour count look like a decimal.
    format = new Intl.NumberFormat(TAGS[locale], { useGrouping: false, minimumIntegerDigits });
    formatters.set(key, format);
  }
  return format;
}

/**
 * Whole units only, never fractional and never grouped:
 * 2 j 5 h, 3 h 20 min, 25 min, then m:ss in the last five minutes.
 */
export function formatCountdown(milliseconds: number, locale: SiteLocale): string {
  const total = Math.max(0, Math.floor(milliseconds / 1000));
  const days = Math.floor(total / 86_400);
  const hours = Math.floor((total % 86_400) / 3_600);
  const minutes = Math.floor((total % 3_600) / 60);
  const seconds = total % 60;
  const units = UNITS[locale];
  const plain = (value: number) => numberFormat(locale, 1).format(value);
  const padded = (value: number) => numberFormat(locale, 2).format(value);
  if (days > 0) return hours > 0 ? `${plain(days)} ${units.d} ${plain(hours)} ${units.h}` : `${plain(days)} ${units.d}`;
  if (hours > 0) return `${plain(hours)} ${units.h} ${padded(minutes)} ${units.m}`;
  if (total >= 300) return `${plain(minutes)} ${units.m}`;
  return `${plain(minutes)}:${padded(seconds)}`;
}

/** How often a visible countdown needs to repaint: every second only when seconds are shown. */
export function countdownTickMs(remainingMs: number): number {
  return remainingMs <= 5 * 60_000 + 1000 ? 1000 : 15_000;
}
