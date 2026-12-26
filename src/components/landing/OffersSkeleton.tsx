import styles from "./live-offers.module.css";

/** Placeholder shown while the public offers load (used as the Suspense fallback). */
export function OffersSkeleton({ label }: { label: string }) {
  return (
    <div className={styles.skeletonGrid} role="status" aria-label={label}>
      {[0, 1, 2].map((i) => <div key={i} className={styles.skeleton} aria-hidden="true" />)}
    </div>
  );
}
