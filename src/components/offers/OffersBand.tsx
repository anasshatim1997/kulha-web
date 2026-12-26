"use client";

import { useEffect, useRef } from "react";
import { ArrowDown, Leaf } from "lucide-react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { useReservations } from "@/components/reservations/ReservationsProvider";
import { trackOffersEvent } from "@/lib/analytics/offers-events";
import { campaignCopy } from "@/lib/offers/campaign-copy";
import { BandTicket } from "@/components/offers/BandTicket";
import { hintReservesTicket, type BandHints } from "@/lib/offers/band-hints";
import styles from "./OffersBand.module.css";

/** A marketing campaign hero. It promotes the marketplace; it never renders basket listings. */
export function OffersBand({ locale, hints }: { locale: SiteLocale; hints: BandHints }) {
  const copy = campaignCopy(locale);
  const reservations = useReservations();
  const ticketExpected = hintReservesTicket(hints) && reservations.session === "loading";
  const viewed = useRef(false);

  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    trackOffersEvent("band_view", { target: "brand_campaign", locale });
  }, [locale]);

  const trackCampaignClick = () => {
    trackOffersEvent("band_click", { target: "brand_campaign", value: "explore_baskets", locale });
  };

  return (
    <div className={styles.top}>
      <section className={styles.hero} aria-label={copy.ariaLabel}>
        <div className={styles.heroImage} aria-hidden="true" />
        <div className={styles.heroContent}>
          <span className={styles.heroEyebrow}>
            <Leaf size={15} strokeWidth={2.5} aria-hidden="true" />
            {copy.eyebrow}
          </span>
          <h1 className={styles.heroTitle}>{copy.title}</h1>
          <p className={styles.heroDescription}>{copy.description}</p>
          <div className={styles.heroActions}>
            <a className={styles.heroCta} href="#kulha-offers-results" onClick={trackCampaignClick}>
              {copy.cta}
              <ArrowDown size={17} strokeWidth={2.7} aria-hidden="true" />
            </a>
            <span className={styles.heroFootnote}>{copy.footnote}</span>
          </div>
        </div>
      </section>
      {ticketExpected ? <div className={styles.skTicket} aria-hidden="true" data-slot="ticket-pending" /> : <BandTicket locale={locale} />}
    </div>
  );
}
