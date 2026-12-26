"use client";

import { useEffect, useState } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { useSession } from "@/components/session/SessionProvider";
import { offerAreaLabel } from "@/lib/offers/design-copy";
import type { OfferSearch } from "@/lib/offers/public-api";
import { marketplaceCopy } from "@/lib/offers/marketplace-copy";
import styles from "./OffersHero.module.css";

type Props = {
  locale: SiteLocale;
  search: OfferSearch;
  period: "tonight" | "tomorrow" | "none" | "unavailable";
  count: number | null;
  greeting: "morning" | "evening";
};

function BasketIllustration() {
  return (
    <svg className={styles.illustration} viewBox="0 0 210 150">
      <g className={styles.basketFloat}>
        <path d="M56 61 72 23c4-10 17-10 21 0l12 28" fill="none" stroke="#f4c766" strokeWidth="9" strokeLinecap="round" />
        <path d="M49 58h112l-13 75H62L49 58Z" fill="#d96b42" stroke="#f2c56f" strokeWidth="7" strokeLinejoin="round" />
        <path d="M61 73h88M66 92h80M70 111h72" stroke="#f5d59b" strokeWidth="5" strokeLinecap="round" opacity=".8" />
        <g className={styles.fruitWobble}>
          <path d="M87 56c-2-19 9-33 26-32 17 1 24 15 18 33-7 18-35 17-44-1Z" fill="#e8a63e" stroke="#ffdf96" strokeWidth="5" />
          <path d="M111 24c2-10 10-14 17-12" fill="none" stroke="#5d8b4a" strokeWidth="5" strokeLinecap="round" />
        </g>
        <path d="M52 54c-4-13 3-24 14-23 9 1 12 11 8 23" fill="#8eb76a" stroke="#d9edb9" strokeWidth="5" />
        <path d="M147 55c-3-15 7-26 18-21 7 3 8 13 3 21" fill="#81a85d" stroke="#d6e7ac" strokeWidth="5" />
      </g>
      <path d="M28 112c13-8 24-8 35 0M159 30c9-7 16-7 24 0" fill="none" stroke="#f4c766" strokeWidth="3" strokeLinecap="round" opacity=".7" />
    </svg>
  );
}

export function OffersHero({ locale, search, period, count, greeting }: Props) {
  const t = marketplaceCopy(locale);
  const { state } = useSession();
  const [animatedCount, setAnimatedCount] = useState(0);
  const name = state.status === "authenticated" ? (state.user.fullName.trim().split(/\s+/)[0] || "") : "";
  const locationLabel = offerAreaLabel(locale, search) ?? t.location;
  const greetingText = greeting === "evening" ? t.greetingEvening : t.greetingMorning;
  const template = period === "tonight"
    ? (name ? t.tonightNamed : t.tonight)
    : period === "tomorrow"
      ? (name ? t.tomorrowNamed : t.tomorrow)
      : period === "unavailable"
        ? t.availabilityUnavailable
        : (name ? t.noneNamed : t.none);
  const formattedCount = animatedCount.toLocaleString(locale === "fr" ? "fr-MA" : locale === "ar" ? "ar-MA" : "en-MA");
  const headline = template
    .replace("{greeting}", greetingText)
    .replace("{name}", name)
    .replace("{count}", formattedCount);

  useEffect(() => {
    if (count === null) return;
    const target = Math.max(0, count);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Nothing to animate (reduced motion, or zero baskets): the first frame lands straight on the target.
    const duration = reduce || target === 0 ? 0 : 800;
    const start = performance.now();
    let frame = 0;
    const update = (time: number) => {
      const progress = duration === 0 ? 1 : Math.min(1, (time - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedCount(Math.round(target * eased));
      if (progress < 1) frame = window.requestAnimationFrame(update);
    };
    frame = window.requestAnimationFrame(update);
    return () => window.cancelAnimationFrame(frame);
  }, [count]);

  return (
    <section className={styles.hero} aria-labelledby="offers-hero-title">
      <div className={styles.copy}>
        <p className={styles.eyebrow}>{period === "tonight" && <span className={styles.liveDot} aria-hidden="true" />}{period === "tonight" ? t.availableNow : period === "tomorrow" ? t.pickupTomorrow : period === "unavailable" ? t.availabilityUnavailable : t.allBaskets}</p>
        <h1 id="offers-hero-title">{headline}</h1>
        <div className={styles.location}><span className={styles.locationChip}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 10.2c0 5.1-7 10.3-7 10.3S5 15.3 5 10.2a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.35"/></svg>{locationLabel}</span></div>
      </div>
      <div className={styles.visual} aria-hidden="true"><BasketIllustration /></div>
    </section>
  );
}
