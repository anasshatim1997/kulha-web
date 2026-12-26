"use client";

import { useEffect, useState } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { marketplaceCopy } from "@/lib/offers/marketplace-copy";
import { parsePickupInstant } from "@/lib/offers/format";
import styles from "./PickupCountdown.module.css";

const UNITS: Record<SiteLocale, { d: string; h: string; m: string; s: string }> = {
  fr: { d: "j", h: "h", m: "min", s: "s" },
  en: { d: "d", h: "h", m: "min", s: "s" },
  ar: { d: "ي", h: "س", m: "د", s: "ث" },
};

function formatCountdown(totalSeconds: number, locale: SiteLocale): string {
  const units = UNITS[locale];
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  const parts = [`${pad(hours)} ${units.h}`, `${pad(minutes)} ${units.m}`];
  if (totalSeconds <= 30 * 60) parts.push(`${pad(seconds)} ${units.s}`);
  if (days > 0) parts.unshift(`${pad(days)} ${units.d}`);
  return parts.join(" ");
}

export function getPickupCountdownDuration(minutes: number, locale: SiteLocale): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return hours > 0 ? `${hours} ${UNITS[locale].h} ${remainingMinutes} ${UNITS[locale].m}` : `${remainingMinutes} ${UNITS[locale].m}`;
}

export function formatPickupCountdown(totalSeconds: number, locale: SiteLocale): string {
  return formatCountdown(totalSeconds, locale);
}

export function PickupCountdown({ pickupEnd, locale }: { pickupEnd: string; locale: SiteLocale }) {
  const [now, setNow] = useState<number | null>(null);
  let endMs = Number.NaN;
  try { endMs = parsePickupInstant(pickupEnd).getTime(); } catch { endMs = Number.NaN; }
  const validEnd = Number.isFinite(endMs);
  const remaining = now === null || !validEnd ? null : Math.floor((endMs - now) / 1000);
  const expired = remaining !== null && remaining <= 0;
  const underThirty = remaining !== null && remaining > 0 && remaining <= 30 * 60;
  const t = marketplaceCopy(locale);

  useEffect(() => {
    if (!validEnd || expired) return;
    const update = () => setNow(Date.now());
    update();
    const interval = window.setInterval(update, underThirty ? 1000 : 60_000);
    return () => window.clearInterval(interval);
  }, [expired, underThirty, pickupEnd, validEnd]);

  if (!validEnd || remaining === null || expired) return null;
  const tone = remaining <= 5 * 60 ? styles.urgent : remaining <= 15 * 60 ? styles.amber : styles.calm;
  const duration = formatCountdown(remaining, locale);

  return (
    <span className={`${styles.countdown} ${tone}`} title={`${t.pickupEndsIn} ${duration}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
      <span>{t.pickupEndsIn} <bdi dir="ltr">{duration}</bdi></span>
    </span>
  );
}
