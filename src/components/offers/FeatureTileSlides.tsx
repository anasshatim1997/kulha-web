"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import type { PublicOffer } from "@/lib/offers/public-api";
import { trackOffersEvent } from "@/lib/analytics/offers-events";
import { cartCopy } from "@/lib/cart/cart-copy";
import { cartItemFromOffer } from "@/lib/cart/cart-item";
import { formatPickupWindow } from "@/lib/offers/format";
import { getMadPriceDisplayParts } from "@/lib/offers/price-display";
import { localizedOfferPath } from "@/lib/offers/paths";
import { marketplaceCopy } from "@/lib/offers/marketplace-copy";
import { featureTileCopy } from "@/lib/offers/tile-copy";
import { casablancaHour, formatClock, type DealSlide, type HourSlide, type SchematicPoint, type SurpriseSlide, type TourSlide } from "@/lib/offers/tile-slides";
import { localePath } from "@/lib/navigation";
import { useCart } from "@/components/cart/CartProvider";
import styles from "./OffersFeatureTile.module.css";

/** The app icon already ships in /public/icons (PWA manifest): the tile reuses the real logo instead of drawing its own. */
const LOGO_SRC = "/icons/icon-512.png";

const rise = (order: number): CSSProperties => ({ "--i": order } as CSSProperties);
const money = (minor: number, locale: SiteLocale) => getMadPriceDisplayParts(minor, locale).full;
const percent = (value: number, locale: SiteLocale) => (locale === "ar" ? `-${value}٪` : `-${value}%`);
const localeTag: Record<SiteLocale, string> = { fr: "fr-MA", en: "en-MA", ar: "ar-MA" };

function pickupLabel(offer: PublicOffer, locale: SiteLocale): string {
  try { return formatPickupWindow(offer.pickupStart, offer.pickupEnd, locale); } catch { return ""; }
}

function Sparks({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="-30 -36 60 44" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="6" strokeLinecap="round" fill="none"><path d="M0-14V-32" /><path d="M-16-10L-28-24" /><path d="M16-10L28-24" /></g>
    </svg>
  );
}

/** Smooth path through the stops (Catmull-Rom to Bezier), in the 0-100 map space. */
function routePath(points: SchematicPoint[]): string {
  if (points.length < 2) return "";
  const p = [points[0], ...points, points[points.length - 1]];
  let d = `M${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 1; i < p.length - 2; i += 1) {
    const [p0, p1, p2, p3] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    d += `C${(p1.x + (p2.x - p0.x) / 6).toFixed(2)} ${(p1.y + (p2.y - p0.y) / 6).toFixed(2)} ${(p2.x - (p3.x - p1.x) / 6).toFixed(2)} ${(p2.y - (p3.y - p1.y) / 6).toFixed(2)} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

function Cta({ href, onClick, children, order }: { href: string; onClick: () => void; children: string; order: number }) {
  const isHash = href.startsWith("#");
  return isHash
    ? <a className={`${styles.cta} ${styles.rise}`} style={rise(order)} href={href} onClick={onClick}>{children}</a>
    : <Link className={`${styles.cta} ${styles.rise}`} style={rise(order)} href={href} onClick={onClick}>{children}</Link>;
}

/** 1. Ta tournée du soir: three shops whose pickup windows really overlap, one button. */
export function TourSlideView({ slide, locale, nowMs }: { slide: TourSlide; locale: SiteLocale; nowMs: number }) {
  const c = featureTileCopy(locale);
  const t = cartCopy(locale);
  const market = marketplaceCopy(locale);
  const cart = useCart();
  const [message, setMessage] = useState<string | null>(null);
  const allIn = slide.stops.every((offer) => cart.has(offer.id));
  const windowLabel = slide.windowStartMs > nowMs
    ? c.tour.between(formatClock(slide.windowStartMs, locale), formatClock(slide.windowEndMs, locale))
    : c.tour.until(formatClock(slide.windowEndMs, locale));
  const panelRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 340, h: 468 });
  useEffect(() => {
    const node = panelRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setSize({ w: Math.round(width), h: Math.round(height) });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  // Schematic map space: percentages of the panel, so pins/chips (HTML) and route/streets (SVG, in px) line up.
  const round2 = (value: number) => Math.round(value * 100) / 100;
  const mapped = slide.points.map((p) => ({ x: round2(14 + p.x * 72), y: round2(13 + p.y * 72) }));
  const px = mapped.map((p) => ({ x: (p.x / 100) * size.w, y: (p.y / 100) * size.h }));

  const addAll = () => {
    let full = false;
    for (const offer of slide.stops) {
      if (cart.has(offer.id)) continue;
      if (cart.add(cartItemFromOffer(offer)) === "full") { full = true; break; }
    }
    setMessage(full ? t.full : null);
    trackOffersEvent("band_add_to_basket", { target: "feature_tile_tour", count: slide.stops.length, locale });
  };

  return (
    <>
      <div className={styles.text}>
        <div>
          <p className={`${styles.kicker} ${styles.rise}`} style={rise(0)}>{c.tour.kicker}</p>
          <h2 className={`${styles.title} ${styles.rise}`} style={rise(1)}>{c.tour.title(slide.stops.length)}</h2>
        </div>
        <ol className={styles.stops}>
          {slide.stops.map((offer, index) => (
            <li key={offer.id} className={styles.rise} style={rise(2 + index)}>
              <span className={styles.stopNum} aria-hidden="true">{index + 1}</span>
              <span className={styles.stopName}><strong><bdi dir="auto">{offer.merchant.name}</bdi></strong><small><bdi dir="auto">{offer.title}</bdi></small></span>
              <span className={styles.stopPrice}>{money(offer.priceMinor, locale)}</span>
            </li>
          ))}
        </ol>
        <div className={styles.foot}>
          <p className={`${styles.meta} ${styles.rise}`} style={rise(5)}>{windowLabel}</p>
          <p className={`${styles.meta} ${styles.rise}`} style={rise(5)}>
            {market.savings} <strong className={styles.accent}>{money(slide.savingsMinor, locale)}</strong> <del>{money(slide.regularMinor, locale)}</del>
          </p>
          {allIn
            ? <Link className={`${styles.cta} ${styles.rise}`} style={rise(6)} href={localePath(locale, "/cart")}>{t.inBasket}</Link>
            : <button type="button" className={`${styles.cta} ${styles.rise}`} style={rise(6)} onClick={addAll}>{c.tour.addAll(money(slide.totalMinor, locale))}</button>}
          <span className={styles.msg} role="status" aria-live="polite">{message}</span>
        </div>
      </div>
      <div ref={panelRef} className={`${styles.panel} ${styles.mapPanel}`} role="img" aria-label={c.tour.mapLabel(slide.stops.length)}>
        <svg className={styles.mapSvg} viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden="true">
          <rect x={size.w * 0.64} y={size.h * 0.66} width={size.w * 0.26} height={size.h * 0.15} rx="14" className={styles.park} />
          <g className={styles.street}>
            <path d={`M-10 ${size.h * 0.24} L${size.w + 10} ${size.h * 0.36}`} /><path d={`M-10 ${size.h * 0.72} L${size.w + 10} ${size.h * 0.6}`} />
            <path d={`M${size.w * 0.36} -10 L${size.w * 0.5} ${size.h + 10}`} /><path d={`M${size.w * 0.86} -10 L${size.w * 0.74} ${size.h + 10}`} />
          </g>
          <path className={styles.route} d={routePath(px)} pathLength={1} />
        </svg>
        {mapped.map((point, index) => {
          const toStart = point.x > 50;
          const room = toStart ? point.x : 100 - point.x; // % of the panel left on the chip's side
          return (
            <span key={slide.stops[index].id} aria-hidden="true">
              <span className={`${styles.pin} ${styles.pinPop}`} style={{ left: `${point.x}%`, top: `${point.y}%`, ...rise(index) }}>{index + 1}</span>
              <span className={`${styles.chip} ${styles.rise}`} style={{ top: `${point.y}%`, maxInlineSize: `calc(${room}% - 34px)`, ...(toStart ? { right: `calc(${100 - point.x}% + 24px)` } : { left: `calc(${point.x}% + 24px)` }), ...rise(index + 2) }}><bdi dir="auto">{slide.stops[index].merchant.name}</bdi></span>
            </span>
          );
        })}
      </div>
    </>
  );
}

/** 2. Ouvre le sac: the real surprise basket, wearing the real logo. */
export function SurpriseSlideView({ slide, locale }: { slide: SurpriseSlide; locale: SiteLocale }) {
  const c = featureTileCopy(locale);
  const offer = slide.offer;
  const hasReference = slide.discountPercent !== null && offer.originalPriceMinor !== null;
  return (
    <>
      <div className={styles.text}>
        <div>
          <p className={`${styles.kicker} ${styles.rise}`} style={rise(0)}>{c.surprise.kicker}</p>
          <h2 className={`${styles.title} ${styles.rise}`} style={rise(1)}>{c.surprise.title}</h2>
        </div>
        <p className={`${styles.lead} ${styles.rise}`} style={rise(2)}>{c.surprise.lead}</p>
        <div className={styles.foot}>
          <Cta href={localizedOfferPath(locale, `/offers/${offer.id}`)} order={3} onClick={() => trackOffersEvent("band_click", { target: "feature_tile_surprise", value: offer.id, locale })}>{c.surprise.cta}</Cta>
        </div>
      </div>
      <div className={`${styles.panel} ${styles.amberPanel}`}>
        <div className={styles.stage}>
          <div className={styles.logoWrap}>
            <Sparks className={`${styles.sparkA} ${styles.pulse}`} />
            <Sparks className={`${styles.sparkB} ${styles.pulse}`} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={`${styles.logo} ${styles.bob}`} src={LOGO_SRC} alt="" width={256} height={256} loading="lazy" decoding="async" />
            <div className={`${styles.sticker} ${styles.stickerPop}`}>
              <div className={styles.stickerInner}>
                <strong>{money(offer.priceMinor, locale)}</strong>
                {hasReference && <span><del>{money(offer.originalPriceMinor as number, locale)}</del> · <bdi dir="ltr">{percent(slide.discountPercent as number, locale)}</bdi></span>}
              </div>
            </div>
          </div>
          <p className={`${styles.caption} ${styles.rise}`} style={rise(4)}>
            <strong>{c.surprise.caption}</strong>
            <span><bdi dir="auto">{offer.merchant.name}</bdi>{pickupLabel(offer, locale) && <> · <bdi dir="auto">{pickupLabel(offer, locale)}</bdi></>}</span>
          </p>
        </div>
      </div>
    </>
  );
}

/** 3. L'heure Kulha: a live clock, how far the window has run, and how many baskets leave before the deadline. */
export function HourSlideView({ slide, locale, nowMs }: { slide: HourSlide; locale: SiteLocale; nowMs: number }) {
  const c = featureTileCopy(locale);
  const fill = Math.min(1, Math.max(0, (nowMs - slide.startMs) / (slide.deadlineMs - slide.startMs)));
  const clock = formatClock(nowMs, locale).split(":");
  const deadline = formatClock(slide.deadlineMs, locale);
  const title = casablancaHour(nowMs) >= 16 ? c.hour.titleEvening : c.hour.titleDay;
  const number = slide.count.toLocaleString(localeTag[locale]);
  return (
    <>
      <div className={styles.text}>
        <div>
          <p className={`${styles.kicker} ${styles.rise}`} style={rise(0)}>{c.hour.kicker}</p>
          <h2 className={`${styles.title} ${styles.rise}`} style={rise(1)}>{title}</h2>
        </div>
        <p className={`${styles.lead} ${styles.rise}`} style={rise(2)}>{c.hour.lead}</p>
        <div className={styles.foot}>
          <Cta href="#offers-baskets-start" order={3} onClick={() => trackOffersEvent("band_click", { target: "feature_tile_hour", count: slide.count, locale })}>{c.hour.cta}</Cta>
        </div>
      </div>
      <div className={`${styles.panel} ${styles.hourPanel}`}>
        <div className={`${styles.clockBlock} ${styles.rise}`} style={rise(1)}>
          <span className={styles.clockLabel}>{c.hour.now}</span>
          <span className={styles.clock} dir="ltr">{clock.length === 2 ? <>{clock[0]}<span className={styles.colon}>:</span>{clock[1]}</> : clock.join(":")}</span>
        </div>
        <div className={styles.rise} style={rise(2)} dir="ltr">
          <div className={styles.bar} role="img" aria-label={c.hour.barLabel}><span className={styles.barFill} style={{ "--fill": fill } as CSSProperties} /></div>
          <div className={styles.barTicks}><span>{formatClock(slide.startMs, locale)}</span><span>{deadline}</span></div>
        </div>
        <div className={`${styles.countRow} ${styles.rise}`} style={rise(3)}>
          <span className={styles.count} dir="ltr">{number}{slide.exact ? "" : "+"}<svg className={styles.swoosh} viewBox="0 0 120 14" aria-hidden="true"><path d="M4 9Q56 1 116 8" /></svg></span>
          <span className={styles.countLabel}>{c.hour.endingLabel(slide.count, deadline)}</span>
        </div>
      </div>
    </>
  );
}

/** 4. Le bon plan du moment: the biggest real saving in DH, as a ticket, with the normal add-to-basket behaviour. */
export function DealSlideView({ slide, locale }: { slide: DealSlide; locale: SiteLocale }) {
  const c = featureTileCopy(locale);
  const t = cartCopy(locale);
  const market = marketplaceCopy(locale);
  const cart = useCart();
  const [message, setMessage] = useState<string | null>(null);
  const offer = slide.offer;
  const inCart = cart.has(offer.id);
  const window = pickupLabel(offer, locale);
  const lowStock = offer.availableUnits <= 5;
  const price = money(offer.priceMinor, locale);

  const add = () => {
    setMessage(cart.add(cartItemFromOffer(offer)) === "full" ? t.full : null);
    trackOffersEvent("band_add_to_basket", { target: "feature_tile_deal", value: offer.id, locale });
  };

  return (
    <>
      <div className={styles.text}>
        <div>
          <p className={`${styles.kicker} ${styles.rise}`} style={rise(0)}>{c.deal.kicker}</p>
          <h2 className={`${styles.title} ${styles.rise}`} style={rise(1)}>{c.deal.title(money(slide.savingMinor, locale))}</h2>
        </div>
        <div className={styles.facts}>
          {window && <p className={`${styles.fact} ${styles.rise}`} style={rise(2)}>{market.pickupWindow} <bdi dir="auto">{window}</bdi></p>}
          {lowStock && <p className={`${styles.fact} ${styles.factStrong} ${styles.rise}`} style={rise(3)}><span className={styles.dot} aria-hidden="true" />{market.stockLeft.replace("{count}", String(offer.availableUnits))}</p>}
        </div>
        <div className={styles.foot}>
          {inCart
            ? <Link className={`${styles.cta} ${styles.rise}`} style={rise(4)} href={localePath(locale, "/cart")}>{t.inBasket}</Link>
            : <button type="button" className={`${styles.cta} ${styles.rise}`} style={rise(4)} onClick={add}>{c.deal.add(price)}</button>}
          <span className={styles.msg} role="status" aria-live="polite">{message}</span>
        </div>
      </div>
      <div className={`${styles.panel} ${styles.greenPanel}`}>
        <div className={`${styles.ticket} ${styles.float}`} role="img" aria-label={`${percent(slide.discountPercent, locale)} · ${price} · ${market.savings} ${money(slide.savingMinor, locale)}`}>
          <div className={styles.ticketTop}>
            <div className={styles.ticketHead}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={LOGO_SRC} alt="" width={44} height={44} loading="lazy" decoding="async" />
              <span><strong><bdi dir="auto">{offer.merchant.name}</bdi></strong><small><bdi dir="auto">{offer.merchant.city}</bdi></small></span>
            </div>
            <p className={styles.ticketPercent} dir="ltr">{percent(slide.discountPercent, locale)}</p>
            <p className={styles.ticketPrice}>{price}</p>
            <p className={styles.ticketWas}><del>{money(offer.originalPriceMinor as number, locale)}</del></p>
          </div>
          <div className={styles.ticketBottom}>
            <span>{market.savings}</span>
            <strong className={styles.ticketSaving}>{money(slide.savingMinor, locale)}<svg className={styles.swoosh} viewBox="0 0 120 14" aria-hidden="true"><path d="M4 9Q56 1 116 8" /></svg></strong>
          </div>
        </div>
      </div>
    </>
  );
}

/** Only shown when the data supports none of the slides above: plain brand message, never stock footage. */
export function BrandSlideView({ locale }: { locale: SiteLocale }) {
  const c = featureTileCopy(locale);
  return (
    <>
      <div className={styles.text}>
        <h2 className={`${styles.title} ${styles.titleLarge} ${styles.rise}`} style={rise(0)}>{c.brand.title}</h2>
        <p className={`${styles.lead} ${styles.rise}`} style={rise(1)}>{c.brand.lead}</p>
        <div className={styles.foot}><Cta href="#offers-baskets-start" order={2} onClick={() => trackOffersEvent("band_click", { target: "feature_tile_brand", locale })}>{c.brand.cta}</Cta></div>
      </div>
      <div className={`${styles.panel} ${styles.amberPanel}`}>
        <div className={styles.stage}>
          <div className={styles.logoWrap}>
            <Sparks className={`${styles.sparkA} ${styles.pulse}`} />
            <Sparks className={`${styles.sparkB} ${styles.pulse}`} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={`${styles.logo} ${styles.bob}`} src={LOGO_SRC} alt="" width={256} height={256} loading="lazy" decoding="async" />
          </div>
        </div>
      </div>
    </>
  );
}
