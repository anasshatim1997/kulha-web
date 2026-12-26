import { headings } from "@/lib/i18n/landing-headings";
import Image from "next/image";
import type { ReactNode } from "react";
import { siteCopy, type SiteLocale } from "@/lib/i18n/site-copy";
import { landingCopy } from "@/lib/i18n/landing-copy";
import { Reveal } from "@/components/landing/motion/Reveal";
import { SectionHead } from "@/components/landing/SectionHead";
import shared from "./shared.module.css";
import styles from "./benefits.module.css";

/** Line icons drawn with pathLength=1 so one stroke-dash rule animates all of them. Order matches siteCopy.benefits.items. */
const ICONS: ReactNode[] = [
  <><path pathLength={1} d="M4 12.5 12.5 4H20v7.5L11.5 20 4 12.5Z" /><circle pathLength={1} cx="16" cy="8" r="1.4" /></>,
  <><path pathLength={1} d="M20 5c-9 0-14 4-14 10 0 2 .8 3.4 2 4 .2-5 3.5-8 8-9.5-3.2 2-5 4.6-5.4 8.6C16 17.6 20 13 20 5Z" /><path pathLength={1} d="M5 20c1-2 2.4-3.4 4-4.4" /></>,
  <><path pathLength={1} d="M4 9.5 5.5 4h13L20 9.5" /><path pathLength={1} d="M5 10v10h14V10" /><path pathLength={1} d="M10 20v-5h4v5" /></>,
  <><path pathLength={1} d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" /><circle pathLength={1} cx="12" cy="10" r="2.5" /></>,
];

export function BenefitsSection({ locale }: { locale: SiteLocale }) {
  const t = siteCopy[locale].benefits;
  const l = landingCopy[locale].benefits;
  return (
    <section className={`${shared.section} ${styles.section}`} aria-labelledby="benefits-title">
      <div className={shared.wrap}>
        <SectionHead kicker={l.kicker} id="benefits-title" title={headings[locale].benefits} lead={t.lead} />
        <ul className={styles.grid}>
          {t.items.map(([title, body], i) => (
            <li key={title}>
              <Reveal delay={i * 100} className={styles.item}>
                <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[i]}</svg>
                <h3>{title}</h3>
                <p>{body}</p>
              </Reveal>
            </li>
          ))}
        </ul>
        <Reveal className={styles.impact}>
          <Image src="/landing/orange.svg" alt="" width={96} height={96} className={styles.impactArt} />
          <div>
            <h3>{l.impactTitle}</h3>
            <p>{l.impactBody}</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
