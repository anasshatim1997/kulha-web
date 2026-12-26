"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type TouchEvent as ReactTouchEvent } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { useSession } from "@/components/session/SessionProvider";
import { bannerCopy } from "@/lib/offers/banner-copy";
import { offerCategoryLabel } from "@/lib/offers/public-copy";
import { formatMad } from "@/lib/offers/format";
import { localizedOfferPath } from "@/lib/offers/paths";
// Type-only imports: the server loader stays out of the client bundle.
import type { BannerCampaign, CampaignExample } from "@/lib/offers/banner-featured";
import styles from "./OffersBanner.module.css";

const AUTOPLAY_MS = 6000;
const FALLBACK_PRICE_CAP_MINOR = 3000;

const COPY = {
  fr: {
    title: "Les bons plans du moment", cta: "Voir les paniers", under: "Moins de {price}",
    one: "panier à sauver", many: "paniers à sauver", example: "Exemple :", instead: "au lieu de",
    prev: "Offre précédente", next: "Offre suivante", goTo: "Aller à la diapo {n}", pause: "Mettre en pause", play: "Relancer le défilement",
  },
  en: {
    title: "Best deals right now", cta: "See baskets", under: "Under {price}",
    one: "basket to rescue", many: "baskets to rescue", example: "Example:", instead: "instead of",
    prev: "Previous slide", next: "Next slide", goTo: "Go to slide {n}", pause: "Pause", play: "Resume autoplay",
  },
  ar: {
    title: "أفضل العروض الآن", cta: "عرض السلال", under: "أقل من {price}",
    one: "سلة لإنقاذها", many: "سلة لإنقاذها", example: "مثال:", instead: "بدلًا من",
    prev: "الشريحة السابقة", next: "الشريحة التالية", goTo: "الانتقال إلى الشريحة {n}", pause: "إيقاف مؤقت", play: "استئناف التشغيل",
  },
} as const;

function discountPercent(e: CampaignExample): number {
  if (e.originalPriceMinor === null || e.originalPriceMinor <= e.priceMinor) return 0;
  return Math.round(((e.originalPriceMinor - e.priceMinor) / e.originalPriceMinor) * 100);
}

/** The example with the biggest saving (falls back to the first one). */
function bestExample(examples: CampaignExample[]): CampaignExample | undefined {
  return examples.reduce<CampaignExample | undefined>((best, e) => (best === undefined || discountPercent(e) > discountPercent(best) ? e : best), undefined);
}

const Icon = {
  prev: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>,
  next: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>,
  pause: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2" /><rect x="14" y="5" width="4" height="14" rx="1.2" /></svg>,
  play: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>,
  arrow: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>,
};

export function OffersBanner({ locale, campaigns: campaignsProp }: { locale: SiteLocale; campaigns?: BannerCampaign[] }) {
  const campaigns = useMemo(() => campaignsProp ?? [], [campaignsProp]);
  const t = bannerCopy(locale);
  const copy = COPY[locale];
  const { state } = useSession();
  const name = state.status === "authenticated" ? (state.user.fullName.trim().split(/\s+/)[0] || "") : "";
  const hello = name ? t.helloNamed.replace("{name}", name) : t.hello;
  const numbers = useMemo(() => new Intl.NumberFormat(locale === "fr" ? "fr-MA" : locale === "ar" ? "ar-MA" : "en-MA"), [locale]);

  const count = campaigns.length;
  const [index, setIndex] = useState(0);
  const [hovering, setHovering] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  const active = count ? Math.min(index, count - 1) : 0;
  const playing = count > 1 && !reducedMotion && !userPaused && !hovering;

  const go = useCallback((next: number) => {
    if (count) setIndex(((next % count) + count) % count);
  }, [count]);

  // One timer per slide: any manual change restarts it.
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setIndex((current) => (current + 1) % count), AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [playing, active, count]);

  const onTouchStart = (event: ReactTouchEvent) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (event: ReactTouchEvent) => {
    const start = touchStartX.current;
    touchStartX.current = null;
    const end = event.changedTouches[0]?.clientX;
    if (start === null || end === undefined) return;
    const delta = end - start;
    if (Math.abs(delta) < 48) return;
    const forward = locale === "ar" ? delta > 0 : delta < 0;
    go(active + (forward ? 1 : -1));
  };

  if (!count) return null;

  const listPath = localizedOfferPath(locale, "/offers");

  return (
    <section
      className={styles.root}
      style={{ "--dur": `${AUTOPLAY_MS}ms` } as CSSProperties}
      aria-roledescription="carousel"
      aria-label={t.label}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovering(true); }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse") setHovering(false); }}
      onFocus={() => setHovering(true)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setHovering(false); }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <h2 className="sr-only">{copy.title}</h2>

      <div className={styles.slides} aria-live={playing ? "off" : "polite"}>
        {campaigns.map((c, i) => {
          const isActive = i === active;
          const kicker = c.category
            ? offerCategoryLabel(locale, c.category)
            : copy.under.replace("{price}", formatMad(c.maxPriceMinor ?? FALLBACK_PRICE_CAP_MINOR, locale));
          const params = new URLSearchParams(c.category ? { category: c.category } : { maxPriceMinor: String(c.maxPriceMinor ?? FALLBACK_PRICE_CAP_MINOR) });
          const href = `${listPath}?${params.toString()}#kulha-offers-results`;
          const example = bestExample(c.examples);
          const examplePct = example ? discountPercent(example) : 0;
          return (
            <div
              key={c.id}
              className={styles.slide}
              data-active={isActive ? "true" : "false"}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${count}`}
              aria-hidden={!isActive}
            >
              <div className={styles.text}>
                <p className={styles.hello}>{hello}</p>
                <p className={styles.kicker}><bdi dir="auto">{kicker}</bdi></p>
                <p className={styles.big}>
                  <b>{numbers.format(c.total)}</b>
                  <span>{c.total === 1 ? copy.one : copy.many}</span>
                </p>
                {example && (
                  <p className={styles.example}>
                    {copy.example} <bdi dir="auto">{example.merchantName}</bdi> · <strong>{formatMad(example.priceMinor, locale)}</strong>
                    {example.originalPriceMinor !== null && examplePct > 0 && <> {copy.instead} <del>{formatMad(example.originalPriceMinor, locale)}</del></>}
                  </p>
                )}
                <Link className={styles.cta} href={href} tabIndex={isActive ? 0 : -1}>
                  {copy.cta}
                  {Icon.arrow}
                </Link>
              </div>

              <div className={styles.collage} aria-hidden="true">
                {c.examples.map((e) => {
                  const pct = discountPercent(e);
                  return (
                    <div key={e.id} className={styles.tile}>
                      {e.imageUrl
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img className={styles.photo} src={e.imageUrl} alt="" loading={i === 0 ? "eager" : "lazy"} decoding="async" />
                        : <span className={styles.noPhoto} />}
                      {pct > 0 && <span className={styles.off}>{locale === "ar" ? `-${pct}٪` : `-${pct}%`}</span>}
                      <span className={styles.price}>{formatMad(e.priceMinor, locale)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <div className={styles.controls}>
          <button type="button" className={`${styles.ctl} ${styles.navBtn}`} aria-label={copy.prev} onClick={() => go(active - 1)}>{Icon.prev}</button>
          <div className={styles.dots}>
            {campaigns.map((c, i) => (
              <button
                key={c.id}
                type="button"
                className={styles.dot}
                data-active={i === active ? "true" : undefined}
                data-playing={playing && i === active ? "true" : undefined}
                aria-label={copy.goTo.replace("{n}", String(i + 1))}
                aria-current={i === active}
                onClick={() => go(i)}
              ><span /></button>
            ))}
          </div>
          <button type="button" className={`${styles.ctl} ${styles.navBtn}`} aria-label={copy.next} onClick={() => go(active + 1)}>{Icon.next}</button>
          {!reducedMotion && (
            <button type="button" className={styles.ctl} aria-label={userPaused ? copy.play : copy.pause} onClick={() => setUserPaused((paused) => !paused)}>
              {userPaused ? Icon.play : Icon.pause}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
