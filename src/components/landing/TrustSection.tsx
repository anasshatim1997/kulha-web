import { siteCopy, type SiteLocale } from "@/lib/i18n/site-copy";
import { landingCopy } from "@/lib/i18n/landing-copy";
import { localePath } from "@/lib/navigation";
import { Reveal } from "@/components/landing/motion/Reveal";
import { SectionHead } from "@/components/landing/SectionHead";
import { TrackedLink } from "@/components/landing/TrackedLink";
import shared from "./shared.module.css";
import styles from "./trust.module.css";

/** What the customer can check before reserving, plus the honest pilot status. Uses the approved `siteCopy.trust` wording. */
export function TrustSection({ locale }: { locale: SiteLocale }) {
  const t = siteCopy[locale].trust;
  const href = (path: string) => localePath(locale, path);
  return (
    <section id="trust" className={`${shared.section} ${shared.onDark}`} aria-labelledby="trust-title">
      <div className={shared.wrap}>
        <SectionHead light kicker={landingCopy[locale].trust.kicker} id="trust-title" title={t.title} lead={t.lead} />
        <ul className={styles.grid}>
          {t.items.map(([title, body], i) => (
            <li key={title}>
              <Reveal delay={(i % 3) * 90} className={styles.item}>
                <span className={styles.tick} aria-hidden="true">✓</span>
                <h3>{title}</h3>
                <p>{body}</p>
              </Reveal>
            </li>
          ))}
        </ul>
        <Reveal className={styles.pilot}>
          <div>
            <h3>{t.pilotTitle}</h3>
            <p>{t.pilotBody}</p>
          </div>
          <div className={styles.actions}>
            <TrackedLink href={href("/register")} className={shared.btn} event="landing_cta_click" params={{ placement: "trust_pilot_primary", locale }}>{t.pilotPrimary}<span className={shared.arrow} aria-hidden="true">↗</span></TrackedLink>
            <TrackedLink href={href("/merchant/apply")} className={`${shared.btn} ${shared.btnGhost}`} event="landing_shop_cta_click" params={{ placement: "trust_pilot_secondary", locale }}>{t.pilotSecondary}</TrackedLink>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
