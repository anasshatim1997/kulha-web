"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type TouchEvent } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import type { PublicOffer } from "@/lib/offers/public-api";
import { trackOffersEvent } from "@/lib/analytics/offers-events";
import { useTick } from "@/lib/hooks/use-tick";
import { featureTileCopy } from "@/lib/offers/tile-copy";
import { buildTileSlides } from "@/lib/offers/tile-slides";
import { BrandSlideView, DealSlideView, HourSlideView, SurpriseSlideView, TourSlideView } from "@/components/offers/FeatureTileSlides";
import styles from "./OffersFeatureTile.module.css";

/** How long each slide stays. The progress bar runs for exactly this long and its end moves to the next slide. */
const SLIDE_MS = 7000;
const MINUTE_MS = 60_000;

const chevron = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
);
const pauseIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2" /><rect x="14" y="5" width="4" height="14" rx="1.2" /></svg>
);
const playIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>
);

/**
 * The big tile at the top of the marketplace grid.
 * Up to four slides, each built from real baskets (see lib/offers/tile-slides.ts); a slide the data cannot support is never shown.
 * Autoplay pauses on hover, keyboard focus, a hidden tab and when the tile is off screen, and never runs with reduced motion.
 */
export function OffersFeatureTile({ locale, offers, nowIso, sortedByPickupEnd = false, complete = false }: {
  locale: SiteLocale;
  offers: readonly PublicOffer[];
  /** Server time, so the first client render matches the server HTML. */
  nowIso?: string;
  sortedByPickupEnd?: boolean;
  complete?: boolean;
}) {
  const copy = featureTileCopy(locale);
  const rootRef = useRef<HTMLElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const seenKinds = useRef(new Set<string>());
  const impression = useRef(false);

  const [nowMs, setNowMs] = useState(() => {
    const parsed = nowIso ? Date.parse(nowIso) : Number.NaN;
    return Number.isFinite(parsed) ? parsed : Date.now();
  });
  const [active, setActive] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Whole minutes: the slides (and the clock) only change when the minute does.
  const minuteMs = Math.floor(nowMs / MINUTE_MS) * MINUTE_MS;
  const slides = useMemo(
    () => buildTileSlides(offers, minuteMs, { sortedByPickupEnd, complete }),
    [offers, minuteMs, sortedByPickupEnd, complete],
  );
  const count = slides.length;
  const index = Math.min(active, Math.max(count - 1, 0));
  const playing = count > 1 && !reducedMotion && !userPaused && !hovering && !keyboardFocus && inView && pageVisible;

  useTick(setNowMs, 30_000);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener?.("change", update);
    return () => media.removeEventListener?.("change", update);
  }, []);

  useEffect(() => {
    const update = () => setPageVisible(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      // No observer support: treat the tile as on screen. Deferred, so the effect body itself never sets state.
      const fallback = window.setTimeout(() => setInView(true), 0);
      return () => window.clearTimeout(fallback);
    }
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.25 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const currentKind = slides[index]?.kind ?? "brand";
  useEffect(() => {
    if (!inView) return;
    if (!impression.current) {
      impression.current = true;
      trackOffersEvent("band_view", { target: "feature_tile", count: slides.length, locale });
    }
    if (!seenKinds.current.has(currentKind)) {
      seenKinds.current.add(currentKind);
      trackOffersEvent("band_view", { target: `feature_tile_${currentKind}`, locale });
    }
  }, [currentKind, inView, locale, slides.length]);

  const goTo = useCallback((target: number, byUser: boolean) => {
    if (count === 0) return;
    const next = ((target % count) + count) % count;
    setActive(next);
    setCycle((value) => value + 1);
    if (byUser) trackOffersEvent("band_tab_select", { target: "feature_tile", tab: slides[next]?.kind, value: next, locale });
  }, [count, locale, slides]);

  const advance = useCallback(() => goTo(index + 1, false), [goTo, index]);

  const onFocus = (event: FocusEvent<HTMLElement>) => {
    // Only keyboard focus pauses: a mouse click on a dot must not freeze the tile for good.
    if (event.target.matches(":focus-visible")) setKeyboardFocus(true);
  };
  const onBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setKeyboardFocus(false);
  };
  const onTouchStart = (event: TouchEvent) => {
    const touch = event.touches[0];
    touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  };
  const onTouchEnd = (event: TouchEvent) => {
    const start = touchStart.current;
    const touch = event.changedTouches[0];
    touchStart.current = null;
    if (!start || !touch || count < 2) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const forward = locale === "ar" ? dx > 0 : dx < 0;
    goTo(index + (forward ? 1 : -1), true);
  };

  return (
    <section
      ref={rootRef}
      className={styles.tile}
      dir={locale === "ar" ? "rtl" : "ltr"}
      aria-roledescription="carousel"
      aria-label={copy.region}
      data-testid="offers-feature-tile"
      data-slides={count}
      data-playing={playing ? "true" : "false"}
      style={{ "--slide-ms": `${SLIDE_MS}ms` } as CSSProperties}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={onFocus}
      onBlur={onBlur}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className={styles.viewport} aria-live={playing ? "off" : "polite"}>
        {count === 0 ? (
          <div className={styles.slide} data-kind="brand" data-active="true" role="group" aria-roledescription="slide" aria-label={copy.slideLabel(1, 1)}>
            <BrandSlideView locale={locale} />
          </div>
        ) : slides.map((slide, i) => (
          <div
            key={slide.kind}
            className={styles.slide}
            data-kind={slide.kind}
            data-active={i === index ? "true" : "false"}
            role="group"
            aria-roledescription="slide"
            aria-label={copy.slideLabel(i + 1, count)}
            aria-hidden={i === index ? undefined : true}
          >
            {slide.kind === "tour" && <TourSlideView slide={slide} locale={locale} nowMs={minuteMs} />}
            {slide.kind === "surprise" && <SurpriseSlideView slide={slide} locale={locale} />}
            {slide.kind === "hour" && <HourSlideView slide={slide} locale={locale} nowMs={minuteMs} />}
            {slide.kind === "deal" && <DealSlideView slide={slide} locale={locale} />}
          </div>
        ))}
      </div>

      {count > 1 && (
        <div className={styles.controls}>
          <div className={styles.segments}>
            {slides.map((slide, i) => (
              <button
                key={slide.kind}
                type="button"
                className={styles.seg}
                data-state={i < index ? "done" : i === index ? "active" : "next"}
                aria-label={copy.goTo(i + 1)}
                aria-current={i === index ? "true" : undefined}
                onClick={() => goTo(i, true)}
              >
                {i === index && !reducedMotion && (
                  <span
                    key={cycle}
                    className={styles.fill}
                    style={{ animationPlayState: playing ? "running" : "paused" }}
                    onAnimationEnd={advance}
                  />
                )}
              </button>
            ))}
          </div>
          <div className={styles.buttons}>
            <button type="button" className={`${styles.ctl} ${styles.prev}`} aria-label={copy.previous} onClick={() => goTo(index - 1, true)}>{chevron}</button>
            {!reducedMotion && (
              <button type="button" className={styles.ctl} aria-label={userPaused ? copy.play : copy.pause} aria-pressed={userPaused} onClick={() => setUserPaused((value) => !value)}>
                {userPaused ? playIcon : pauseIcon}
              </button>
            )}
            <button type="button" className={`${styles.ctl} ${styles.nextBtn}`} aria-label={copy.next} onClick={() => goTo(index + 1, true)}>{chevron}</button>
          </div>
        </div>
      )}
    </section>
  );
}
