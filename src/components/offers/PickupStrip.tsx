"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Clock, Navigation, QrCode, ShoppingBag, TriangleAlert } from "lucide-react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { ReservationQrCode } from "@/components/reservations/ReservationQrCode";
import { localePath } from "@/lib/navigation";
import { formatPickupWindow } from "@/lib/offers/format";
import { topSlotCopy } from "@/lib/offers/top-slot-copy";
import { trackOffersEvent } from "@/lib/analytics/offers-events";
import { useTick } from "@/lib/hooks/use-tick";
import { countdownTickMs, formatCountdown, msToBoundary, pickupPhase, type ActiveReservation } from "@/lib/reservations/pickup-phase";
import styles from "./OffersTopSlot.module.css";

function directionsUrl(shop: string, address: string, city: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([shop, address, city].filter(Boolean).join(", "))}`;
}

/**
 * The reminder for someone with something to collect. Utility, not promo:
 * it says what to do right now and puts the code one tap away.
 */
export function PickupStrip({ locale, item, more, initialNow, fresh }: {
  locale: SiteLocale;
  item: ActiveReservation;
  /** Other reservations still to collect. */
  more: number;
  initialNow: number;
  fresh: boolean;
}) {
  const { reservation, instants } = item;
  const copy = topSlotCopy(locale);
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(initialNow);

  const phase = pickupPhase(now, instants);
  const remaining = msToBoundary(now, instants, phase);
  const tick = countdownTickMs(remaining);
  useTick(setNow, tick, true, reservation.reference);

  if (phase === "ended") return null;

  let window_ = "";
  try { window_ = formatPickupWindow(reservation.pickupStart, reservation.pickupEnd, locale); } catch { window_ = ""; }
  const label = phase === "upcoming" ? copy.stripUpcoming : phase === "open" ? copy.stripOpen : copy.stripClosing;
  const Icon = phase === "closing" ? TriangleAlert : phase === "open" ? ShoppingBag : Clock;
  const detailsHref = localePath(locale, `/reservations/${encodeURIComponent(reservation.reference)}`);
  const moreLabel = more === 1 ? copy.moreOne : copy.moreMany.replace("{n}", String(more));
  const event = { state: "pickup" as const, phase, locale };

  return (
    <section className={styles.root} data-slot="pickup" data-fresh={fresh ? "true" : undefined} aria-label={copy.stripLabel}>
      <div className={styles.strip} data-phase={phase}>
        <div className={styles.stripMain}>
          <span className={styles.stripIcon} aria-hidden="true"><Icon size={22} strokeWidth={2.4} /></span>
          <div className={styles.stripText}>
            <p className={styles.stripTitle}>{label} <bdi dir="ltr" className={styles.stripTime}>{formatCountdown(remaining, locale)}</bdi></p>
            <p className={styles.stripMeta}>
              <strong className={styles.stripShop}><bdi dir="auto">{reservation.merchantName}</bdi></strong>
              {window_ && <span><bdi dir="auto">{window_}</bdi></span>}
              {more > 0 && (
                <Link className={styles.stripMore} href={localePath(locale, "/reservations")} onClick={() => trackOffersEvent("pickup_details_click", { ...event, target: "reservations" })}>{moreLabel}</Link>
              )}
            </p>
          </div>
        </div>

        <div className={styles.stripActions}>
          <a
            className={styles.btnGhost}
            href={directionsUrl(reservation.merchantName, reservation.merchantAddress, reservation.merchantCity)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackOffersEvent("pickup_directions_click", event)}
          >
            <Navigation size={17} strokeWidth={2.4} aria-hidden="true" />
            <span>{copy.directions}<span className="sr-only"> {copy.newTab}</span></span>
          </a>
          <button
            type="button"
            className={styles.btnPrimary}
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => { setOpen((value) => !value); trackOffersEvent("pickup_code_toggle", { ...event, open: !open }); }}
          >
            <QrCode size={17} strokeWidth={2.4} aria-hidden="true" />
            <span>{open ? copy.hideCode : copy.code}</span>
          </button>
        </div>

        {open && (
          <div id={panelId} className={styles.codePanel}>
            {reservation.pickupQrPayload && (
              <div className={styles.qr}><ReservationQrCode payload={reservation.pickupQrPayload} label={copy.codeTitle} /></div>
            )}
            <div className={styles.codeBody}>
              <p className={styles.codeLabel}>{copy.codeTitle}</p>
              <p className={styles.code} dir="ltr">{reservation.pickupCode}</p>
              <p className={styles.codeHint}>{copy.codeHint}</p>
            </div>
            <Link className={styles.codeLink} href={detailsHref} onClick={() => trackOffersEvent("pickup_details_click", { ...event, target: "reservation" })}>{copy.details}</Link>
          </div>
        )}
      </div>
    </section>
  );
}
