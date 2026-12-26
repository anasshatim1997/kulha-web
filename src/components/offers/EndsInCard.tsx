"use client";

import { casablancaTimeZone } from "@/lib/time/casablanca";
import { useState } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { useTick } from "@/lib/hooks/use-tick";
import { bandCopy } from "@/lib/offers/band-copy";
import { detailCopy } from "@/lib/offers/detail-copy";
import { parsePickupInstant } from "@/lib/offers/format";
import { countdownTickMs, formatCountdown } from "@/lib/reservations/pickup-phase";
import styles from "./offer-detail.module.css";

const TAGS: Record<SiteLocale, string> = { fr: "fr-MA", en: "en-MA", ar: "ar-MA" };

/** "Se termine dans 38 min" with the bar draining as the pickup window closes. Hidden once it is over. */
export function EndsInCard({ pickupStart, pickupEnd, locale, className = "" }: { pickupStart: string; pickupEnd: string; locale: SiteLocale; className?: string }) {
  const [now, setNow] = useState(() => Date.now());
  let start = Number.NaN;
  let end = Number.NaN;
  try { start = parsePickupInstant(pickupStart).getTime(); end = parsePickupInstant(pickupEnd).getTime(); } catch { /* nothing to show */ }
  const valid = Number.isFinite(start) && Number.isFinite(end) && end > start;
  const remaining = valid ? end - now : 0;
  const tick = countdownTickMs(remaining);

  useTick(setNow, tick, valid);

  if (!valid || remaining <= 0) return null;
  const until = new Intl.DateTimeFormat(TAGS[locale], { timeZone: casablancaTimeZone(end), hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(end));
  const share = Math.min(1, Math.max(0.04, remaining / (end - start)));

  return (
    <div className={`${styles.cd} ${className}`}>
      <div className={styles.hotrow}>
        <span><i aria-hidden="true" />{bandCopy(locale).endsIn} <bdi dir="ltr" suppressHydrationWarning>{formatCountdown(remaining, locale)}</bdi></span>
        <small><bdi dir="ltr">{detailCopy(locale).until(until)}</bdi></small>
      </div>
      <div className={styles.cbar} aria-hidden="true"><i style={{ width: `${Math.round(share * 100)}%` }} suppressHydrationWarning /></div>
    </div>
  );
}
