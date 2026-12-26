import { headings } from "@/lib/i18n/landing-headings";
import { siteCopy, type SiteLocale } from "@/lib/i18n/site-copy";
import { landingCopy } from "@/lib/i18n/landing-copy";
import { localePath } from "@/lib/navigation";
import { BrandBag } from "@/components/landing/BrandBag";
import { Reveal } from "@/components/landing/motion/Reveal";
import { TrackedLink } from "@/components/landing/TrackedLink";
import shared from "./shared.module.css";
import styles from "./final-cta.module.css";

export function FinalCta({ locale }: { locale: SiteLocale }) {
  const t = siteCopy[locale].cta;
  const href = (path: string) => localePath(locale, path);
  return (
    <section className={styles.section} aria-labelledby="final-cta-title">
      <Reveal className={styles.inner} variant="none">
        <div className={styles.flood} aria-hidden="true" />
        <div className={`${shared.wrap} ${styles.grid}`}>
          <div className={styles.copy}>
            <p className={`${shared.kicker} ${styles.kick}`}>{landingCopy[locale].finalCta.kicker}</p>
            <h2 id="final-cta-title" className={styles.title}>{headings[locale].final}</h2>
            <p className={styles.lead}>{t.lead}</p>
            <div className={styles.actions}>
              <TrackedLink href={href("/register")} className={`${shared.btn} ${shared.btnForest}`} event="landing_cta_click" params={{ placement: "final_primary", locale }}>{t.primary}<span className={shared.arrow} aria-hidden="true">↗</span></TrackedLink>
              <TrackedLink href={href("/merchant/apply")} className={`${shared.btn} ${styles.ghost}`} event="landing_shop_cta_click" params={{ placement: "final_secondary", locale }}>{t.secondary}</TrackedLink>
            </div>
          </div>
          <div className={styles.bag} aria-hidden="true">
            <BrandBag variant="idle" sizes="(max-width: 860px) 52vw, 340px" sunColor="rgb(255 255 255 / .38)" />
          </div>
        </div>
      </Reveal>
    </section>
  );
}
