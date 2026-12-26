import type { SiteLocale } from "@/lib/i18n/site-copy";
import { publicOfferCopy } from "@/lib/offers/public-copy";
import styles from "./OffersTopSlot.module.css";

/**
 * Loading shape of the top slot. No hooks and no "use client", so the route-level loading.tsx can use it too.
 * "intro" matches the first-basket block, "pickup" matches the slim reminder strip.
 */
export function TopSlotSkeleton({ kind, locale }: { kind: "intro" | "pickup"; locale: SiteLocale }) {
  const label = publicOfferCopy(locale).loading;
  return (
    <div className={styles.root} data-slot={kind === "pickup" ? "pending" : "intro-loading"} role="status" aria-label={label}>
      {kind === "intro" ? (
        <div className={styles.skIntro} aria-hidden="true">
          <span className={`${styles.skLine} ${styles.skTitle}`} data-tone="dark" />
          <span className={`${styles.skLine} ${styles.skText}`} data-tone="dark" />
          <span className={`${styles.skLine} ${styles.skButton}`} data-tone="dark" />
        </div>
      ) : (
        <div className={styles.skStrip} aria-hidden="true">
          <span className={`${styles.skLine} ${styles.skDot}`} data-tone="light" />
          <span className={styles.skStripText}>
            <span className={`${styles.skLine} ${styles.skTitle}`} data-tone="light" style={{ height: 16 }} />
            <span className={`${styles.skLine} ${styles.skText}`} data-tone="light" />
          </span>
        </div>
      )}
    </div>
  );
}
