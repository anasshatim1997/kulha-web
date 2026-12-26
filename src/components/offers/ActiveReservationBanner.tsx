"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { useSession } from "@/components/session/SessionProvider";
import { api } from "@/lib/api/client";
import { useTick } from "@/lib/hooks/use-tick";
import type { Reservation, ReservationPage } from "@/lib/reservations/types";
import { formatPickupWindow, parsePickupInstant } from "@/lib/offers/format";
import { marketplaceCopy } from "@/lib/offers/marketplace-copy";
import styles from "./ActiveReservationBanner.module.css";

function formatRemaining(milliseconds: number, locale: SiteLocale) {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  const formatter = new Intl.NumberFormat(locale === "fr" ? "fr-MA" : locale === "ar" ? "ar-MA" : "en-MA", { minimumIntegerDigits: 2 });
  if (hours > 0) return `${formatter.format(hours)}h ${formatter.format(minutes)}min`;
  return `${formatter.format(minutes)}:${formatter.format(remainingSeconds)}`;
}

export function ActiveReservationBanner({ locale }: { locale: SiteLocale }) {
  const { state } = useSession();
  const t = marketplaceCopy(locale);
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (state.status !== "authenticated" || !state.user.roles.includes("CUSTOMER")) return;
    let active = true;
    api.get<ReservationPage>("/reservations?status=upcoming&page=0&size=10")
      .then((page) => {
        if (!active) return;
        const current = page.items.find((item) => item.classification === "UPCOMING" && item.status !== "CANCELLED" && item.status !== "EXPIRED");
        setReservation(current ?? null);
      })
      .catch(() => { if (active) setReservation(null); });
    return () => { active = false; };
  }, [state]);

  let reservationEnd = Number.NaN;
  if (reservation) {
    try { reservationEnd = parsePickupInstant(reservation.pickupEnd).getTime(); } catch { reservationEnd = Number.NaN; }
  }
  // Until the first tick there is no trustworthy "now" (reading the clock while rendering is impure), so nothing is judged yet.
  const reservationRemaining = now === null ? Number.NaN : reservationEnd - now;
  const reservationExpired = now !== null && Number.isFinite(reservationEnd) && reservationRemaining <= 0;
  const underThirtyMinutes = Number.isFinite(reservationRemaining) && reservationRemaining > 0 && reservationRemaining <= 30 * 60 * 1000;

  useTick(setNow, underThirtyMinutes ? 1000 : 60_000, Boolean(reservation) && !reservationExpired, reservation);

  if (!reservation) return null;

  let pickupWindow = reservation.pickupStart;
  let end = Number.NaN;
  try {
    pickupWindow = formatPickupWindow(reservation.pickupStart, reservation.pickupEnd, locale);
    end = parsePickupInstant(reservation.pickupEnd).getTime();
  } catch {
    pickupWindow = reservation.pickupStart;
  }
  const remaining = now === null || !Number.isFinite(end) ? null : Math.max(0, end - now);
  const href = locale === "fr" ? `/reservations/${encodeURIComponent(reservation.reference)}` : `/${locale}/reservations/${encodeURIComponent(reservation.reference)}`;

  return (
    <aside className={styles.banner} aria-label={t.reservationTitle}>
      <div className={styles.mark} aria-hidden="true">✓</div>
      <div className={styles.details}>
        <p className={styles.eyebrow}>{t.reservationTitle}</p>
        <h2><bdi dir="auto">{reservation.merchantName}</bdi> · <bdi dir="auto">{reservation.offerTitle}</bdi></h2>
        <p className={styles.meta}><span>{pickupWindow}</span>{remaining !== null && <span><strong>{t.reservationTimeLeft}:</strong> <bdi dir="ltr">{formatRemaining(remaining, locale)}</bdi></span>}</p>
        <p className={styles.address}><strong>{t.reservationAddress}:</strong> <bdi dir="auto">{reservation.merchantAddress}, {reservation.merchantCity}</bdi></p>
      </div>
      <Link className={styles.cta} href={href}>{t.reservationCta}<span aria-hidden="true">↗</span></Link>
    </aside>
  );
}
