"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CircleCheck } from "lucide-react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { useReservations } from "@/components/reservations/ReservationsProvider";
import { trackOffersEvent } from "@/lib/analytics/offers-events";
import { useTick } from "@/lib/hooks/use-tick";
import { bandCopy } from "@/lib/offers/band-copy";
import { pickupDayTime } from "@/lib/offers/band-data";
import { localePath } from "@/lib/navigation";
import {
  countdownTickMs, formatCountdown, isWithinStripHorizon, msToBoundary, pickupPhase,
} from "@/lib/reservations/pickup-phase";
import styles from "./OffersBand.module.css";

/**
 * A compact reminder for the customer's own upcoming pickup. It only appears when there is something to collect
 * within 48 hours and counts down to the opening first, then to the closing.
 */
export function BandTicket({ locale }: { locale: SiteLocale }) {
  const { active, now: providerNow } = useReservations();
  const lead = active.find((entry) => isWithinStripHorizon(providerNow, entry.instants)) ?? null;
  const [now, setNow] = useState(providerNow);

  const phase = lead ? pickupPhase(now, lead.instants) : null;
  const remaining = lead && phase ? msToBoundary(now, lead.instants, phase) : 0;
  const tick = countdownTickMs(remaining);
  const reference = lead?.reservation.reference;
  useTick(setNow, tick, Boolean(reference), reference);

  if (!lead || !phase || phase === "ended") return null;

  const copy = bandCopy(locale);
  const { reservation, instants } = lead;
  const { day, time } = pickupDayTime(instants.start, instants.end, now, locale);
  const dayLabel = day === "today" ? copy.ticketDay.today : day === "tomorrow" ? copy.ticketDay.tomorrow : day;
  const statusWord = phase === "upcoming" ? copy.ticketOpensIn : phase === "open" ? copy.ticketLeft : copy.ticketClosesIn;
  const status = `${statusWord} ${formatCountdown(remaining, locale)}`;
  const href = localePath(locale, `/reservations/${encodeURIComponent(reservation.reference)}`);
  const track = () => trackOffersEvent("ticket_click", { phase, count: active.length, locale });

  return (
    <>
      <div className={styles.ticket} role="region" aria-label={copy.ticketAria(reservation.merchantName, `${dayLabel} ${time}`, status)}>
        <span className={styles.tLab}>{copy.ticketLabel}</span>
        <span className={styles.tName}><bdi dir="auto">{reservation.merchantName}</bdi></span>
        <span className={styles.tInfo}><bdi dir="auto">{dayLabel} {time}</bdi> · <bdi dir="ltr">{status}</bdi></span>
        <Link className={styles.tGo} href={href} onClick={track}>
          {copy.ticketCta}
          <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" className={styles.flip} />
        </Link>
      </div>
      <Link className={styles.ticketRow} href={href} onClick={track} aria-label={copy.ticketAria(reservation.merchantName, `${dayLabel} ${time}`, status)}>
        <span className={styles.tIc} aria-hidden="true"><CircleCheck size={20} strokeWidth={2.4} /></span>
        <span className={styles.tTxt}>
          <span className={styles.tLab}>{copy.ticketLabelShort}</span>
          <span className={styles.tMain}><bdi dir="auto">{reservation.merchantName}</bdi></span>
          <span className={styles.tSm}><bdi dir="auto">{time}</bdi> · <bdi dir="ltr">{status}</bdi></span>
        </span>
        <span className={styles.tArrow} aria-hidden="true"><ArrowRight size={20} strokeWidth={2.4} className={styles.flip} /></span>
      </Link>
    </>
  );
}
