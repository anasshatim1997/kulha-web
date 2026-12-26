import styles from "./offer-detail.module.css";

/** Loading shape of the basket page: same grid, same blocks, same proportions as <OfferDetail>. */
export function OfferDetailSkeleton() {
  return (
    <article className={styles.page} aria-busy="true">
      <div className={styles.wrap}>
        <div className={styles.top2}>
          <span className={styles.sk} style={{ width: 150, height: 44 }} aria-hidden="true" />
          <span className={styles.sk} style={{ width: 200, height: 14 }} aria-hidden="true" />
        </div>
        <div className={styles.dl} aria-hidden="true">
          <div className={`${styles.stage} ${styles.skStage}`} />
          <aside className={styles.aside}>
            <div className={styles.mer}>
              <span className={styles.sk} style={{ width: 50, height: 50, borderRadius: 16 }} />
              <div style={{ display: "grid", gap: 8 }}>
                <span className={styles.sk} style={{ width: 140, height: 14 }} />
                <span className={styles.sk} style={{ width: 96, height: 12 }} />
              </div>
            </div>
            <div style={{ display: "grid", gap: 10 }}>
              <span className={styles.sk} style={{ width: "82%", height: 40 }} />
              <span className={styles.sk} style={{ width: "100%", height: 12 }} />
              <span className={styles.sk} style={{ width: "70%", height: 12 }} />
            </div>
            <div className={styles.facts}>
              {[0, 1, 2].map((item) => <span key={item} className={styles.sk} style={{ height: 74, borderRadius: 18 }} />)}
            </div>
            <div className={styles.buy}>
              <span className={styles.sk} style={{ width: 150, height: 52 }} />
              <span className={styles.sk} style={{ width: "100%", height: 62 }} />
            </div>
          </aside>
        </div>
      </div>
      <span className="sr-only">Loading offer</span>
    </article>
  );
}
