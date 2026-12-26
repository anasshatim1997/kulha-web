import type { SiteLocale } from "@/lib/i18n/site-copy";
import { getMadPriceDisplayParts } from "@/lib/offers/price-display";
import styles from "./bag-price-tag.module.css";

/** Marketing example shown on the bag: swap for a real basket price before launch. */
export const TAG_WAS = 90;
export const TAG_NOW = 30;

const LABEL: Record<SiteLocale, (now: string, was: string) => string> = {
  fr: (now, was) => `Panier à ${now} au lieu de ${was}`,
  en: (now, was) => `Basket for ${now} instead of ${was}`,
  ar: (now, was) => `سلة بـ ${now} بدل ${was}`,
};

/**
 * Hang tag stuck on the bag. In the hero it just pops in; inside BagScene (`scroll`) the big number is counted down
 * from the full price to the basket price by the scroll position (BagScene writes `[data-tag-now]` and `--tg`).
 */
export function BagPriceTag({ locale, scroll = false }: { locale: SiteLocale; scroll?: boolean }) {
  const was = getMadPriceDisplayParts(TAG_WAS * 100, locale);
  const now = getMadPriceDisplayParts(TAG_NOW * 100, locale);
  const pct = Math.round((1 - TAG_NOW / TAG_WAS) * 100);
  return (
    <div className={`${styles.tag}${scroll ? ` ${styles.live}` : ""}`} dir="ltr" role="img" aria-label={LABEL[locale](now.full, was.full)}>
      <span className={styles.pct} aria-hidden="true">-{pct}%</span>
      <div className={styles.plate} aria-hidden="true">
        <span className={styles.hole} />
        <del className={styles.was}>{was.full}</del>
        <span className={styles.now}><b data-tag-now="">{now.major}</b><small>{now.currency}</small></span>
      </div>
    </div>
  );
}
