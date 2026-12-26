"use client";

import Image from "next/image";
import { useCallback, useRef, type CSSProperties } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { landingCopy } from "@/lib/i18n/landing-copy";
import { BrandBag } from "@/components/landing/BrandBag";
import { useReducedMotion } from "@/components/landing/motion/useReducedMotion";
import { useScrollProgress } from "@/components/landing/motion/useScrollProgress";
import styles from "./bag-scene.module.css";

const CARDS = [
  { src: "/landing/art-bakery.webp", tx: -34, ty: -6, rot: -8 },
  { src: "/landing/art-meals.webp", tx: 34, ty: -10, rot: 7 },
  { src: "/landing/art-produce.webp", tx: -30, ty: 24, rot: 6 },
  { src: "/landing/art-grocery.webp", tx: 31, ty: 22, rot: -6 },
] as const;

/**
 * Pinned scroll scene: while the visitor scrolls through a tall section, the bag stays put, three captions take turns
 * and four baskets fly out of it. Progress is written straight to CSS custom properties (no React state), so scrolling
 * never re-renders. Without motion (reduced-motion, no JS) the same content is a calm static composition.
 */
export function BagScene({ locale }: { locale: SiteLocale }) {
  const l = landingCopy[locale].scene;
  const reduced = useReducedMotion();
  const sceneRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef(-1);

  const onProgress = useCallback((p: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.style.setProperty("--p", p.toFixed(4));
    const step = p < 0.34 ? 0 : p < 0.68 ? 1 : 2;
    if (step !== stepRef.current) {
      stepRef.current = step;
      stage.dataset.step = String(step);
    }
  }, []);
  useScrollProgress(sceneRef, onProgress, !reduced);

  return (
    <section ref={sceneRef} className={styles.scene} aria-label={l.label}>
      <div ref={stageRef} className={styles.stage} data-step="0">
        <div className={styles.captions}>
          {l.captions.map((caption, i) => <p key={caption} className={styles.caption} data-i={i}>{caption}</p>)}
        </div>
        <div className={styles.bagWrap}>
          <BrandBag variant="idle" sizes="(max-width: 760px) 60vw, 400px" sunColor="rgb(253 190 46 / .3)" />
        </div>
        <ul className={styles.cards} aria-hidden="true">
          {CARDS.map((card, i) => (
            <li key={card.src} className={styles.card} style={{ "--tx": card.tx, "--ty": card.ty, "--rot": `${card.rot}deg`, "--i": i } as CSSProperties}>
              <Image src={card.src} alt="" width={600} height={360} sizes="(max-width: 700px) 32vw, 240px" />
              <span>{l.cards[i]}</span>
            </li>
          ))}
        </ul>
        <p className={styles.hint} aria-hidden="true">{l.scrollHint}<i /></p>
      </div>
    </section>
  );
}
