"use client";

import { useId, useState } from "react";
import { trackLandingEvent } from "@/lib/analytics/landing-events";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import styles from "./faq.module.css";

/**
 * Accordion with real buttons (aria-expanded / aria-controls). Answers stay in the DOM when closed, so search engines and
 * assistive tech still see them, and the same questions are described in the page's FAQ structured data.
 */
export function FaqAccordion({ items, locale }: { items: readonly (readonly [string, string])[]; locale: SiteLocale }) {
  const base = useId();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className={styles.list}>
      {items.map(([question, answer], i) => {
        const isOpen = open === i;
        return (
          <div key={question} className={styles.item} data-open={isOpen ? "" : undefined}>
            <h3>
              <button
                type="button"
                id={`${base}-q${i}`}
                className={styles.q}
                aria-expanded={isOpen}
                aria-controls={`${base}-a${i}`}
                onClick={() => {
                  setOpen(isOpen ? null : i);
                  if (!isOpen) trackLandingEvent("landing_faq_toggle", { placement: "faq", label: String(i + 1), locale });
                }}
              >
                <span>{question}</span>
                <b aria-hidden="true" />
              </button>
            </h3>
            <div id={`${base}-a${i}`} role="region" aria-labelledby={`${base}-q${i}`} className={styles.a}>
              <div><p>{answer}</p></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
