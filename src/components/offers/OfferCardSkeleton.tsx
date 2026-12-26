import styles from "./OfferProgressiveGrid.module.css";

/** Same anatomy as OfferCard: offer image, item title, merchant, pickup, price and cart action. Server-safe (no hooks). */
export function CardSkeleton({ featured = false }: { featured?: boolean }) {
  return (
    <div className={`${styles.skCard}${featured ? ` ${styles.skCardFeatured}` : ""}`} aria-hidden="true">
      <span className={styles.skMedia} />
      <span className={styles.skBody}>
        <span className={`${styles.skLine} ${styles.skTitle}`} />
        <span className={`${styles.skLine} ${styles.skSub}`} />
        <span className={`${styles.skLine} ${styles.skWhen}`} />
        <span className={styles.skFoot}>
          <span className={`${styles.skLine} ${styles.skPrice}`} />
          <span className={styles.skBtn} />
        </span>
      </span>
    </div>
  );
}
