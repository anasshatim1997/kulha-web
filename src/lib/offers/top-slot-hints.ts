import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/auth/cookies";
import type { TopSlotHints, TopSlotVariant } from "@/lib/offers/top-slot";

/**
 * First-party functional cookies (no personal data) that let the server paint the right top slot
 * on the very first byte instead of flashing a skeleton or the wrong state.
 */
export const HINT_COOKIES = {
  variant: "kulha_exp_top",
  introOff: "kulha_intro_off",
  booked: "kulha_booked",
  pickup: "kulha_pickup",
} as const;

type CookieJar = { get(name: string): { value: string } | undefined };

/** Server side. A visitor without a variant cookie gets a random one; the client then persists the same value. */
export function readTopSlotHints(jar: CookieJar, random: () => number = Math.random): TopSlotHints {
  const stored = jar.get(HINT_COOKIES.variant)?.value;
  const variant: TopSlotVariant = stored === "A" || stored === "B" ? stored : random() < 0.5 ? "A" : "B";
  return {
    signedIn: Boolean(jar.get(ACCESS_COOKIE)?.value || jar.get(REFRESH_COOKIE)?.value),
    variant,
    introOff: jar.get(HINT_COOKIES.introOff)?.value === "1",
    booked: jar.get(HINT_COOKIES.booked)?.value === "1",
    pickup: jar.get(HINT_COOKIES.pickup)?.value === "1",
  };
}

export const YEAR_SECONDS = 365 * 24 * 60 * 60;

/** Client side. `value: null` deletes the cookie. Never throws. */
export function writeHint(name: string, value: string | null, maxAgeSeconds: number = YEAR_SECONDS): void {
  if (typeof document === "undefined") return;
  try {
    const secure = window.location.protocol === "https:" ? "; secure" : "";
    document.cookie = `${name}=${value ?? ""}; path=/; max-age=${value === null ? 0 : Math.max(1, Math.floor(maxAgeSeconds))}; samesite=lax${secure}`;
  } catch {
    /* a blocked cookie only costs a skeleton on the next visit */
  }
}

export function readHint(name: string): string | null {
  if (typeof document === "undefined") return null;
  try {
    const match = document.cookie.split("; ").find((entry) => entry.startsWith(`${name}=`));
    return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
  } catch {
    return null;
  }
}
