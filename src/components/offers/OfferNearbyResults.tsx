"use client";

import type { ReactNode } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { publicOfferCopy } from "@/lib/offers/public-copy";
import { OfferCard } from "@/components/offers/OfferCard";
import { useOfferNearby } from "@/components/offers/OfferNearbyContext";
import gridStyles from "./OfferProgressiveGrid.module.css";
import styles from "./OfferNearbyResults.module.css";

export function OfferNearbyResults({ locale, children }: { locale: SiteLocale; children: ReactNode }) {
  const { results, clearResults } = useOfferNearby();
  const t = publicOfferCopy(locale);
  if (!results) return <>{children}</>;
  if (results.items.length === 0) {
    return (
      <>
        <section className={styles.empty} role="status" lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
          <span aria-hidden="true">⌖</span>
          <div><strong>{t.nearbyEmptyTitle}</strong><p>{t.nearbyEmptyBody}</p></div>
          <button type="button" onClick={clearResults}>{t.showAllBaskets}</button>
        </section>
        {children}
      </>
    );
  }
  return (
    <section className={styles.section} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} aria-labelledby="kulha-nearby-title">
      <div className={styles.header}>
        <div><h2 id="kulha-nearby-title">{t.nearbyTitle}</h2><p>{t.nearbySubTitle}</p></div>
        <div className={styles.actions}><p className={styles.count} role="status"><strong>{results.total}</strong> {results.total === 1 ? t.resultCountOne : t.resultCount}</p><button type="button" onClick={clearResults}>{t.showAllBaskets}</button></div>
      </div>
      <div className={gridStyles.grid}>
        {results.items.map((offer, index) => <OfferCard key={offer.id} offer={offer} locale={locale} priority={index === 0} />)}
      </div>
      <p className={styles.footnote}>{t.nearbyPrivacyNote}</p>
    </section>
  );
}
