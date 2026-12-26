"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { siteCopy, type SiteLocale } from "@/lib/i18n/site-copy";
import { landingCopy } from "@/lib/i18n/landing-copy";
import { useReducedMotion } from "@/components/landing/motion/useReducedMotion";
import { useInViewOnce } from "@/components/landing/motion/useInViewOnce";
import styles from "./shops.module.css";

const STEP_MS = 3200;

/**
 * Self-playing preview of the merchant flow: contents -> price -> collection window -> published.
 * It uses placeholder bars instead of numbers, is labelled as illustrative, and stops auto-playing as soon as the
 * visitor picks a step (or when reduced motion is on, where it simply starts on the last step).
 */
export function ShopDemo({ locale }: { locale: SiteLocale }) {
  const steps = siteCopy[locale].shops.items;
  const l = landingCopy[locale].shops;
  const reduced = useReducedMotion();
  const [ref, inView] = useInViewOnce<HTMLDivElement>({ threshold: 0.35 });
  const [chosen, setChosen] = useState<number | null>(null);
  const [auto, setAuto] = useState(0);

  useEffect(() => {
    if (reduced || !inView || chosen !== null) return;
    const id = window.setInterval(() => setAuto((n) => (n + 1) % (steps.length + 1)), STEP_MS);
    return () => window.clearInterval(id);
  }, [reduced, inView, chosen, steps.length]);

  // While auto-playing the index runs one past the last step: that extra beat shows the "reservation arrives" toast.
  const index = reduced ? steps.length - 1 : chosen ?? auto;
  const current = Math.min(index, steps.length - 1);
  const published = index >= steps.length - 1;
  const showToast = index === steps.length;

  return (
    <div ref={ref} className={styles.demo}>
      <p className={styles.sample}>{l.sample}</p>
      <div className={styles.window} role="img" aria-label={l.demoLabel}>
        <div className={styles.card} aria-hidden="true">
          <Image src="/landing/art-bakery.webp" alt="" width={600} height={360} sizes="320px" className={styles.cardArt} />
          {l.fields.map((field, i) => (
            <div key={field} className={styles.field} data-filled={current >= i ? "" : undefined}>
              <b>{field}</b>
              <i />
            </div>
          ))}
          <span className={styles.badge} data-on={published ? "" : undefined}>{l.published}</span>
        </div>
        <p className={styles.toast} data-on={showToast ? "" : undefined} aria-hidden="true">{l.reservationToast}</p>
      </div>
      <div className={styles.tabs} role="group" aria-label={l.demoLabel}>
        {steps.map(([title], i) => (
          <button key={title} type="button" className={styles.tab} aria-pressed={current === i && !showToast} onClick={() => setChosen(i)}>
            <span aria-hidden="true">{i + 1}</span>{title}
          </button>
        ))}
      </div>
    </div>
  );
}
