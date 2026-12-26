import type { ReactNode } from "react";
import { keepPunctuationTogether as tidy } from "@/lib/i18n/typography";
import { Reveal } from "@/components/landing/motion/Reveal";
import styles from "./shared.module.css";

/** Kicker + headline + lead used at the top of most sections. */
export function SectionHead({ kicker, title, lead, id, light = false, children }: { kicker?: string; title: string; lead?: string; id?: string; light?: boolean; children?: ReactNode }) {
  return (
    <Reveal className="" variant="up">
      {kicker && <p className={`${styles.kicker}${light ? ` ${styles.light}` : ""}`}>{kicker}</p>}
      <h2 id={id} className={styles.h2}>{tidy(title)}</h2>
      {lead && <p className={styles.lead}>{tidy(lead)}</p>}
      {children}
    </Reveal>
  );
}
