import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/auth/cookies";

/**
 * One first-party functional cookie, `kulha_pickup`, written by ReservationsProvider when someone has a pickup
 * coming up. It lets the server reserve a small reminder slot in the marketplace header, so the page does not jump.
 */
export const HINT_COOKIES = { pickup: "kulha_pickup" } as const;

export type BandHints = { signedIn: boolean; pickup: boolean };
export const DEFAULT_BAND_HINTS: BandHints = { signedIn: false, pickup: false };

type CookieJar = { get(name: string): { value: string } | undefined };

export function readBandHints(jar: CookieJar): BandHints {
  return {
    signedIn: Boolean(jar.get(ACCESS_COOKIE)?.value || jar.get(REFRESH_COOKIE)?.value),
    pickup: jar.get(HINT_COOKIES.pickup)?.value === "1",
  };
}

export const hintReservesTicket = (hints: BandHints): boolean => hints.signedIn && hints.pickup;

/** Client side. `value: null` deletes the cookie. Never throws. */
export function writeHint(name: string, value: string | null, maxAgeSeconds: number): void {
  if (typeof document === "undefined") return;
  try {
    const secure = window.location.protocol === "https:" ? "; secure" : "";
    document.cookie = `${name}=${value ?? ""}; path=/; max-age=${value === null ? 0 : Math.max(1, Math.floor(maxAgeSeconds))}; samesite=lax${secure}`;
  } catch {
    /* a blocked cookie only costs a small layout shift on the next visit */
  }
}
