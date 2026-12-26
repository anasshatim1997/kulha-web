"use client";

import { useState } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { useTick } from "@/lib/hooks/use-tick";
import { bandCopy } from "@/lib/offers/band-copy";
import { parsePickupInstant } from "@/lib/offers/format";
import { countdownTickMs, formatCountdown } from "@/lib/reservations/pickup-phase";
import styles from "./offer-card.module.css";

/** "Se termine dans 38 min" with a bar that drains as the pickup window closes. Only on "ending soon" cards. */
export function EndingBar({ pickupStart, pickupEnd, locale }: { pickupStart: string; pickupEnd: string; locale: SiteLocale }) {
  const [now, setNow] = useState(() => Date.now());
  let start = Number.NaN;
  let end = Number.NaN;
  try { start = parsePickupInstant(pickupStart).getTime(); end = parsePickupInstant(pickupEnd).getTime(); } catch { /* shown as nothing below */ }
  const valid = Number.isFinite(start) && Number.isFinite(end) && end > start;
  const remaining = valid ? end - now : 0;
  const tick = countdownTickMs(remaining);

  useTick(setNow, tick, valid);

  if (!valid || remaining <= 0) return null;
  const share = Math.min(1, Math.max(0.04, remaining / (end - start)));

  return (
    <div className={styles.endrow}>
      <div className={styles.hotrow}>
        <i aria-hidden="true" />
        {/* The server and the browser render a few seconds apart: the time is allowed to differ. */}
        <span>{bandCopy(locale).endsIn} <bdi dir="ltr" suppressHydrationWarning>{formatCountdown(remaining, locale)}</bdi></span>
      </div>
      <div className={styles.cbar} aria-hidden="true"><i style={{ width: `${Math.round(share * 100)}%` }} suppressHydrationWarning /></div>
    </div>
  );
}
