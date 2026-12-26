import styles from "./OffersBand.module.css";

/** Loading placeholder keeps the campaign hero's footprint and the optional reservation-ticket slot. */
export function BandSkeleton({ ticket }: { ticket: boolean }) {
  return (
    <div className={styles.top} role="status" aria-busy="true" data-slot="band-loading">
      <div className={styles.skCampaign} aria-hidden="true">
        <span className={`${styles.skCampaignLine} ${styles.skEyebrow}`} />
        <span className={`${styles.skCampaignLine} ${styles.skHeadline}`} />
        <span className={`${styles.skCampaignLine} ${styles.skDescription}`} />
        <span className={`${styles.skCampaignLine} ${styles.skButton}`} />
      </div>
      {ticket && <div className={styles.skTicket} aria-hidden="true" />}
      <span className="sr-only">…</span>
    </div>
  );
}
