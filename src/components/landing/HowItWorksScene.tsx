"use client";
import { headings } from "@/lib/i18n/landing-headings";

import Image from "next/image";
import { useCallback, useRef, useState, type CSSProperties } from "react";
import { siteCopy, type SiteLocale } from "@/lib/i18n/site-copy";
import { landingCopy } from "@/lib/i18n/landing-copy";
import { trackLandingEvent } from "@/lib/analytics/landing-events";
import { useReducedMotion } from "@/components/landing/motion/useReducedMotion";
import { useScrollProgress } from "@/components/landing/motion/useScrollProgress";
import { Reveal } from "@/components/landing/motion/Reveal";
import shared from "./shared.module.css";
import styles from "./how-scene.module.css";

const ART = ["/landing/art-bakery.webp", "/landing/art-meals.webp", "/landing/art-produce.webp"] as const;
const SIZE = 9;

/** A decorative, clearly-not-real code: finder squares in three corners and a fixed pseudo-random fill. */
const QR_CELLS: boolean[] = Array.from({ length: SIZE * SIZE }, (_, n) => {
  const r = Math.floor(n / SIZE);
  const c = n % SIZE;
  const finder = (r < 3 && c < 3) || (r < 3 && c >= SIZE - 3) || (r >= SIZE - 3 && c < 3);
  // Finder squares are a ring around an empty centre cell, like a real code.
  if (finder) return !(r % 3 === 1 && c % 3 === 1);
  return ((r * 7 + c * 13 + r * c) % 5) < 2;
});

/**
 * "How it works" as a pinned phone: while the visitor scrolls the section, the phone walks through
 * discover -> reserve -> pick up. The steps are also buttons, so the story works without scrolling,
 * with a keyboard, with reduced motion and without JavaScript animation.
 */
export function HowItWorksScene({ locale }: { locale: SiteLocale }) {
  const t = siteCopy[locale];
  const l = landingCopy[locale].how;
  const steps = t.how.steps;
  const reduced = useReducedMotion();
  const sceneRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const lastReported = useRef(-1);

  const select = useCallback((index: number, manual: boolean) => {
    setActive((current) => (current === index ? current : index));
    if (lastReported.current !== index) {
      lastReported.current = index;
      trackLandingEvent("landing_how_step_view", { placement: manual ? "how_click" : "how_scroll", label: String(index + 1), locale });
    }
  }, [locale]);

  const onProgress = useCallback((p: number) => {
    // The scene is only pinned on wide screens; on narrow ones the buttons are the only control.
    if (window.matchMedia("(max-width: 860px)").matches) return;
    select(Math.min(steps.length - 1, Math.floor(p * steps.length)), false);
  }, [select, steps.length]);
  useScrollProgress(sceneRef, onProgress, !reduced);

  const s = l.screens;
  return (
    <section ref={sceneRef} id="how" className={styles.scene} aria-labelledby="how-title">
      <div className={styles.stage}>
        <div className={`${shared.wrap} ${styles.grid}`}>
          <div className={styles.copy}>
            <Reveal>
              <p className={`${shared.kicker} ${shared.light}`}>{l.kicker}</p>
              <h2 id="how-title" className={shared.h2}>{headings[locale].how}</h2>
              <p className={shared.lead}>{t.how.lead}</p>
            </Reveal>
            <ol className={styles.steps}>
              {steps.map(([title, body], i) => (
                <li key={title}>
                  <button type="button" className={styles.step} aria-current={active === i ? "step" : undefined} data-active={active === i ? "" : undefined} onClick={() => select(i, true)}>
                    <span className={styles.num} aria-hidden="true">{i + 1}</span>
                    <span className={styles.stepText}><strong>{title}</strong><span>{body}</span></span>
                  </button>
                </li>
              ))}
            </ol>
          </div>

          <div className={styles.phoneWrap}>
            <p className={styles.sample}>{l.sample}</p>
            <div className={styles.phone} role="img" aria-label={l.phoneLabel} data-step={active}>
              <div className={styles.notch} aria-hidden="true" />
              <div className={styles.screens} aria-hidden="true">
                <div className={`${styles.screen} ${styles.s0}`}>
                  <h3>{s.discoverTitle}</h3>
                  {s.discoverRows.map((row, i) => (
                    <div key={row} className={styles.row} style={{ "--i": i } as CSSProperties}>
                      <Image src={ART[i]} alt="" width={600} height={360} sizes="64px" />
                      <span><b>{row}</b><i /><i /></span>
                    </div>
                  ))}
                </div>
                <div className={`${styles.screen} ${styles.s1}`}>
                  <Image className={styles.hero} src={ART[1]} alt="" width={600} height={360} sizes="240px" />
                  <h3>{s.reserveTitle}</h3>
                  {s.reserveRows.map((row) => <div key={row} className={styles.field}><b>{row}</b><i /></div>)}
                  <span className={styles.reserve}>{s.reserveButton}</span>
                </div>
                <div className={`${styles.screen} ${styles.s2}`}>
                  <h3>{s.pickupTitle}</h3>
                  <div className={styles.qr}>
                    {QR_CELLS.map((on, n) => <span key={n} data-on={on ? "" : undefined} style={{ "--n": n } as CSSProperties} />)}
                  </div>
                  <p>{s.pickupHint}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
