import { headings } from "@/lib/i18n/landing-headings";
import { siteCopy, type SiteLocale } from "@/lib/i18n/site-copy";
import { landingCopy } from "@/lib/i18n/landing-copy";
import { localePath } from "@/lib/navigation";
import { SectionHead } from "@/components/landing/SectionHead";
import { ShopDemo } from "@/components/landing/ShopDemo";
import { TrackedLink } from "@/components/landing/TrackedLink";
import shared from "./shared.module.css";
import styles from "./shops.module.css";

/** Merchant acquisition: what a shop does on KULHA!, as a small self-playing demo, with two clear next steps. */
export function ShopsSection({ locale }: { locale: SiteLocale }) {
  const t = siteCopy[locale];
  const href = (path: string) => localePath(locale, path);
  return (
    <section id="shops" className={`${shared.section} ${styles.section} ${shared.onDark}`} aria-labelledby="shops-title">
      <div className={`${shared.wrap} ${styles.grid}`}>
        <div>
          <SectionHead kicker={landingCopy[locale].shops.kicker} id="shops-title" title={headings[locale].shops} lead={t.shops.lead} />
          <div className={styles.actions}>
            <TrackedLink href={href("/merchant/apply")} className={`${shared.btn} ${shared.btnForest}`} event="landing_shop_cta_click" params={{ placement: "shops_apply", locale }}>
              {t.cta.secondary}<span className={shared.arrow} aria-hidden="true">↗</span>
            </TrackedLink>
            <TrackedLink href={href("/for-shops")} className={shared.link} event="landing_shop_cta_click" params={{ placement: "shops_learn_more", locale }}>
              {t.shops.cta}
            </TrackedLink>
          </div>
        </div>
        <ShopDemo locale={locale} />
      </div>
    </section>
  );
}
