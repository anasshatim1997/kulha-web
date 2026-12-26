"use client";

import { casablancaTimeZone } from "@/lib/time/casablanca";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import type { PublicOffer } from "@/lib/offers/public-api";
import { trackOffersEvent } from "@/lib/analytics/offers-events";
import { useTick } from "@/lib/hooks/use-tick";
import { cartItemFromOffer } from "@/lib/cart/cart-item";
import { cartCopy } from "@/lib/cart/cart-copy";
import { formatDistance } from "@/lib/offers/design-copy";
import { marketplaceCopy } from "@/lib/offers/marketplace-copy";
import { getMadPriceDisplayParts } from "@/lib/offers/price-display";
import { roundBannerCopy } from "@/lib/offers/round-banner-copy";
import { featureTileCopy } from "@/lib/offers/tile-copy";
import { buildTileSlides, formatClock, tourRouteKm, type TourSlide } from "@/lib/offers/tile-slides";
import { localePath } from "@/lib/navigation";
import { useCart } from "@/components/cart/CartProvider";
import { flyToCart } from "@/components/cart/fly-to-cart";
import styles from "./EveningRoundBanner.module.css";

const MINUTE_MS = 60_000;
/** The banner collapses for this long before it is removed: keep in step with the transition in the stylesheet. */
const CLOSE_MS = 340;
/** Gap between the baskets of one "Tout ajouter": each token leaves a moment after the previous one. */
const FLIGHT_STAGGER_MS = 130;

/* ---- Dismissal: hidden for the rest of the day in this tab, then it comes back with the next round. ---- */
const DISMISS_KEY = "kulha:evening-round:dismissed";
const DISMISS_EVENT = "kulha:evening-round-dismissed";
/** Holds the choice when storage is unavailable (private mode), so the close button still works until the next page load. */
let dismissedInMemory: string | null = null;

/** "2030-11-10" on the Casablanca calendar, whatever time zone the visitor is in. */
const dayOf = (ms: number) => new Intl.DateTimeFormat("en-CA", { timeZone: casablancaTimeZone(ms) }).format(new Date(ms));

function readDismissed(day: string): boolean {
  if (dismissedInMemory === day) return true;
  try { return window.sessionStorage.getItem(DISMISS_KEY) === day; } catch { return false; }
}

function writeDismissed(day: string): void {
  dismissedInMemory = day;
  try { window.sessionStorage.setItem(DISMISS_KEY, day); } catch { /* the in-memory copy above is enough for this page */ }
  window.dispatchEvent(new Event(DISMISS_EVENT));
}

function subscribeDismissed(listener: () => void): () => void {
  window.addEventListener(DISMISS_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(DISMISS_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

/** Confetti from the pressed button. Skipped with reduced motion or without the Web Animations API. */
function burst(from: HTMLElement) {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || !from.animate) return;
  const box = from.getBoundingClientRect();
  const colors = ["#fdbe2e", "#073324", "#1d6a3f", "#c2301c"];
  for (let i = 0; i < 32; i += 1) {
    const bit = document.createElement("i");
    bit.setAttribute("aria-hidden", "true");
    bit.style.cssText = `position:fixed;z-index:2147483000;pointer-events:none;width:8px;height:12px;border-radius:2px;left:${box.left + box.width / 2}px;top:${box.top + box.height / 2}px;background:${colors[i % 4]}`;
    document.body.appendChild(bit);
    const angle = (i / 32) * Math.PI * 2;
    const reach = 60 + Math.random() * 100;
    const x = Math.cos(angle) * reach;
    const y = Math.sin(angle) * reach;
    bit.animate([
      { transform: "translate(0, 0)", opacity: 1 },
      { transform: `translate(${x}px, ${y - 40}px) rotate(${x * 3}deg)`, opacity: 1, offset: 0.6 },
      { transform: `translate(${x * 1.2}px, ${y + 70}px) rotate(${x * 5}deg)`, opacity: 0 },
    ], { duration: 1000, easing: "cubic-bezier(.15,.7,.4,1)" }).onfinish = () => bit.remove();
  }
}

const rise = (order: number): CSSProperties => ({ "--i": order } as CSSProperties);

const check = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
);
const closeIcon = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
);

/**
 * "Ta tournée du soir": the one evening round the data really supports (three shops of one area whose pickup windows overlap),
 * as a slim banner above the marketplace grid. It renders nothing when there is no honest round to offer.
 * The round is chosen by the same rules as before (lib/offers/tile-slides.ts), so the numbers always match the basket cards below.
 */
export function EveningRoundBanner({ locale, offers, nowIso }: {
  locale: SiteLocale;
  offers: readonly PublicOffer[];
  /** Server time, so the first client render matches the server HTML. */
  nowIso?: string;
}) {
  const r = roundBannerCopy(locale);
  const tourCopy = featureTileCopy(locale).tour;
  const market = marketplaceCopy(locale);
  const t = cartCopy(locale);
  const cart = useCart();
  const rootRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<number | null>(null);
  const impression = useRef(false);

  const [nowMs, setNowMs] = useState(() => {
    const parsed = nowIso ? Date.parse(nowIso) : Number.NaN;
    return Number.isFinite(parsed) ? parsed : Date.now();
  });
  const [closing, setClosing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [peek, setPeek] = useState(false);
  useTick(setNowMs, 30_000);

  // Whole minutes: the round (and its window label) only change when the minute does.
  const minuteMs = Math.floor(nowMs / MINUTE_MS) * MINUTE_MS;
  const day = dayOf(minuteMs);
  const dismissed = useSyncExternalStore(subscribeDismissed, () => readDismissed(day), () => false);
  const tour = useMemo(
    () => buildTileSlides(offers, minuteMs).find((slide): slide is TourSlide => slide.kind === "tour") ?? null,
    [offers, minuteMs],
  );
  const visible = tour !== null && !dismissed;
  const stopCount = tour?.stops.length ?? 0;

  useEffect(() => {
    if (!visible || impression.current) return;
    const node = rootRef.current;
    const seen = () => {
      impression.current = true;
      trackOffersEvent("band_view", { target: "evening_round", count: stopCount, locale });
    };
    if (!node || typeof IntersectionObserver === "undefined") {
      // No observer support: count it as seen. Deferred, so the effect body itself never does the work.
      const fallback = window.setTimeout(seen, 0);
      return () => window.clearTimeout(fallback);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && !impression.current) { seen(); observer.disconnect(); }
    }, { threshold: 0.5 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible, stopCount, locale]);

  useEffect(() => () => { if (closeTimer.current !== null) window.clearTimeout(closeTimer.current); }, []);

  if (!tour || dismissed) return null;

  const money = (minor: number) => getMadPriceDisplayParts(minor, locale).full;
  const amountOnly = (minor: number) => {
    const parts = getMadPriceDisplayParts(minor, locale);
    return parts.full.endsWith(parts.currency) ? parts.full.slice(0, parts.full.length - parts.currency.length).trim() : parts.full;
  };
  const stops = tour.stops;
  const remaining = stops.filter((offer) => !cart.has(offer.id));
  const allIn = remaining.length === 0;
  const routeKm = tourRouteKm(stops);
  const distance = routeKm !== null && routeKm >= 0.05 ? formatDistance(routeKm, locale) : null;
  const windowLabel = tour.windowStartMs > minuteMs
    ? tourCopy.between(formatClock(tour.windowStartMs, locale), formatClock(tour.windowEndMs, locale))
    : tourCopy.until(formatClock(tour.windowEndMs, locale));

  const addAll = (event: MouseEvent<HTMLButtonElement>) => {
    let full = false;
    let flown = 0;
    for (const offer of stops) {
      if (cart.has(offer.id)) continue;
      const status = cart.add(cartItemFromOffer(offer));
      if (status === "full") { full = true; break; }
      if (status === "added") {
        // One token per basket, leaving the button one after the other.
        flyToCart(event.currentTarget, { imageUrl: offer.imageUrl, delayMs: flown * FLIGHT_STAGGER_MS });
        flown += 1;
      }
    }
    if (flown > 0) burst(event.currentTarget);
    setMessage(full ? t.full : null);
    trackOffersEvent("band_add_to_basket", { target: "evening_round", count: stops.length, locale });
  };

  const dismiss = () => {
    trackOffersEvent("band_click", { target: "evening_round_dismiss", locale });
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { writeDismissed(day); return; }
    setClosing(true);
    closeTimer.current = window.setTimeout(() => writeDismissed(day), CLOSE_MS);
  };

  return (
    <div className={styles.wrap} data-closing={closing ? "true" : "false"}>
      <div className={styles.clip}>
        <section
          ref={rootRef}
          className={styles.banner}
          dir={locale === "ar" ? "rtl" : "ltr"}
          aria-label={r.region}
          data-testid="evening-round-banner"
          data-stops={stops.length}
        >
          <div className={styles.peek}>
          <ol className={styles.route}>
            {stops.map((offer, index) => {
              const inBasket = cart.has(offer.id);
              const linked = index > 0 && inBasket && cart.has(stops[index - 1].id);
              return (
                <li key={offer.id} className={styles.stop} style={rise(index)} data-linked={linked ? "true" : undefined}>
                  <span className={styles.dot} data-in={inBasket ? "true" : undefined} aria-hidden="true">{inBasket ? check : index + 1}</span>
                  <span className={styles.sr}><bdi dir="auto">{r.stop(index + 1, offer.merchant.name, money(offer.priceMinor))}</bdi></span>
                </li>
              );
            })}
          </ol>
          <button
            type="button"
            className={styles.peekBtn}
            aria-label={r.peek}
            aria-expanded={peek}
            onPointerEnter={(e) => { if (e.pointerType === "mouse") setPeek(true); }}
            onPointerLeave={(e) => { if (e.pointerType === "mouse") setPeek(false); }}
            onClick={(e) => setPeek((open) => (e.nativeEvent as PointerEvent).pointerType === "mouse" || !open)}
            onBlur={() => setPeek(false)}
            onKeyDown={(e) => { if (e.key === "Escape") setPeek(false); }}
          />
          {peek && (
            <div className={styles.fan}>
              {stops.map((offer, index) => (
                <span key={offer.id} className={styles.card} style={rise(index)}>
                  <span className={styles.photo} style={offer.imageUrl ? { backgroundImage: `url("${offer.imageUrl}")` } : undefined} />
                  <bdi dir="auto">{offer.merchant.name}</bdi>
                  <strong>{money(offer.priceMinor)}</strong>
                </span>
              ))}
            </div>
          )}
          </div>

          <div className={styles.text}>
            <h2 className={styles.title}>{r.title(stops.length, distance)}</h2>
            <p className={styles.sub}>
              <span className={styles.window}>{windowLabel}</span>
              <span className={styles.sep} aria-hidden="true">·</span>
              <span className={styles.shops}>{stops.map((offer, index) => (
                <span key={offer.id}>{index > 0 && (locale === "ar" ? "، " : ", ")}<bdi dir="auto" className={styles.shop}>{offer.merchant.name}</bdi></span>
              ))}</span>
            </p>
          </div>

          <div className={styles.price}>
            <p className={styles.priceLine}>
              <strong>{money(tour.totalMinor)}</strong>
              {tour.regularMinor > tour.totalMinor && <del>{amountOnly(tour.regularMinor)}</del>}
            </p>
            <p className={styles.save}>{market.savings} <strong>{money(tour.savingsMinor)}</strong></p>
          </div>

          {allIn ? (
            <Link className={`${styles.cta} ${styles.ctaDone}`} href={localePath(locale, "/cart")}>{r.viewBasket}</Link>
          ) : (
            <button type="button" className={styles.cta} onClick={addAll} data-cart-fly="">
              {remaining.length === stops.length ? r.addAll : r.addRemaining(remaining.length)}
            </button>
          )}

          <button type="button" className={styles.close} onClick={dismiss} aria-label={r.dismiss}>{closeIcon}</button>
        </section>
        <p className={styles.msg} role="status" aria-live="polite">{message}</p>
        {allIn && <p className={styles.sr} role="status">{r.done}</p>}
      </div>
    </div>
  );
}
