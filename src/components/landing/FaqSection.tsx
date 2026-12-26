import { headings } from "@/lib/i18n/landing-headings";
import { siteCopy, type SiteLocale } from "@/lib/i18n/site-copy";
import { landingCopy } from "@/lib/i18n/landing-copy";
import { localePath } from "@/lib/navigation";
import { FaqAccordion } from "@/components/landing/FaqAccordion";
import { SectionHead } from "@/components/landing/SectionHead";
import { TrackedLink } from "@/components/landing/TrackedLink";
import shared from "./shared.module.css";
import styles from "./faq-section.module.css";

export const LANDING_FAQ_COUNT = 6;

export function FaqSection({ locale }: { locale: SiteLocale }) {
  const t = siteCopy[locale];
  const l = landingCopy[locale].faq;
  return (
    <section id="faq" className={`${shared.section} ${styles.section}`} aria-labelledby="faq-title">
      <div className={`${shared.wrap} ${styles.grid}`}>
        <div className={styles.intro}>
          <SectionHead kicker={l.kicker} id="faq-title" title={headings[locale].faq} lead={t.faq.lead}>
            <p className={styles.more}>
              <TrackedLink href={localePath(locale, "/faq")} className={shared.link} event="landing_cta_click" params={{ placement: "faq_all", locale }}>{l.allQuestions}<span aria-hidden="true">↗</span></TrackedLink>
            </p>
          </SectionHead>
        </div>
        <FaqAccordion items={t.faq.items.slice(0, LANDING_FAQ_COUNT)} locale={locale} />
      </div>
    </section>
  );
}
