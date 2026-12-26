"use client";

import Link from "next/link";
import { useState } from "react";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { cartItemFromOffer } from "@/lib/cart/cart-item";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { merchantInitials } from "@/lib/offers/merchant-initials";
import { formatPickupWindow } from "@/lib/offers/format";
import { localizedOfferPath } from "@/lib/offers/paths";
import type { PublicOffer } from "@/lib/offers/public-api";
import type { Point } from "./CityMap";
import s from "./map.module.css";

export const MORE = {
  fr: { deal: "Meilleur deal", openNow: "Ouvert maintenant", opens: "Ouvre dans", closes: "Ferme dans", day: "j", walk: "min à pied", close: "Fermer", prev: "Commerce précédent", next: "Commerce suivant" },
  en: { deal: "Best deal", openNow: "Open now", opens: "Opens in", closes: "Closes in", day: "d", walk: "min walk", close: "Close", prev: "Previous shop", next: "Next shop" },
  ar: { deal: "أفضل عرض", openNow: "مفتوح الآن", opens: "يفتح بعد", closes: "يغلق بعد", day: "يوم", walk: "دقيقة مشياً", close: "إغلاق", prev: "المتجر السابق", next: "المتجر التالي" },
};

export function pickupStatus(offer: PublicOffer, now: number, locale: SiteLocale) {
  if (!now) return null;
  const t = MORE[locale];
  const start = Date.parse(offer.pickupStart), end = Date.parse(offer.pickupEnd);
  const open = now >= start && now < end;
  const left = (open ? end : start) - now;
  if (!(left > 0)) return null;
  const m = Math.ceil(left / 60000);
  const span = m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${Math.floor(m / 1440)} ${t.day}`;
  return { open, text: `${open ? t.closes : t.opens} ${span}` };
}

// Initials stay visible when a photo is missing or fails to load.
export function Photo({ url, name }: { url?: string | null; name: string }) {
  return <>{merchantInitials(name)}{url && <i className={s.cover} style={{ backgroundImage: `url("${url}")` }} />}</>;
}

type Props = {
  name: string; km: number | null; offers: PublicOffer[]; point: Point | null; now: number; locale: SiteLocale;
  money: (minor: number) => string; leftLabel: string; goLabel: string; onClose: () => void; onRoute: () => void;
};

export function ShopCard({ name, km, offers, point, now, locale, money, leftLabel, goLabel, onClose, onRoute }: Props) {
  const t = MORE[locale];
  const [index, setIndex] = useState(0);
  const offer = offers[Math.min(index, offers.length - 1)];
  const status = pickupStatus(offer, now, locale);
  const was = offer.originalPriceMinor && offer.originalPriceMinor > offer.priceMinor ? offer.originalPriceMinor : null;

  return (
    <section className={s.card} aria-label={name}>
      <button type="button" className={s.close} onClick={onClose} aria-label={t.close}>×</button>
      <div className={s.top}>
        <div className={s.hero}>
          <Photo url={offer.imageUrl} name={name} />
          {was && <span className={s.off}>-{Math.round((1 - offer.priceMinor / was) * 100)}%</span>}
        </div>
        <div className={s.body}>
          <span className={s.shopName}><bdi>{name}</bdi></span>
          <Link className={s.title} href={localizedOfferPath(locale, `/offers/${offer.id}`)}><bdi>{offer.title}</bdi></Link>
          <span className={s.price}><strong>{money(offer.priceMinor)}</strong>{was && <del>{money(was)}</del>}</span>
        </div>
      </div>
      <div className={s.meta}>
        {status && <span className={status.open ? `${s.pill} ${s.live}` : s.pill}>{status.text}</span>}
        <span>{formatPickupWindow(offer.pickupStart, offer.pickupEnd, locale)}</span>
        <span className={offer.availableUnits <= 3 ? s.urgent : undefined}>{offer.availableUnits} {leftLabel}</span>
        {km !== null && <span>≈ {km.toFixed(1)} km</span>}
      </div>
      {offers.length > 1 && (
        <div className={s.thumbs}>
          {offers.map((item, i) => (
            <button key={item.id} type="button" aria-label={item.title} aria-pressed={item.id === offer.id} onClick={() => setIndex(i)}><Photo url={item.imageUrl} name={name} /></button>
          ))}
        </div>
      )}
      <div className={s.actions}>
        {point && <button type="button" className={s.route} onClick={onRoute}>{goLabel}</button>}
        <AddToCartButton key={offer.id} item={cartItemFromOffer(offer)} locale={locale} />
      </div>
    </section>
  );
}

type TripProps = {
  name: string; mode: "walking" | "driving"; message: string; failed: boolean; href: string; closeLabel: string;
  labels: { walking: string; driving: string; retry: string; basket: string; google: string };
  onMode: (mode: "walking" | "driving") => void; onBack: () => void; onClose: () => void;
};

// Slim panel shown while a route is on the map, so the line stays visible.
export function TripCard({ name, mode, message, failed, href, closeLabel, labels, onMode, onBack, onClose }: TripProps) {
  return (
    <section className={s.card} aria-label={name}>
      <button type="button" className={s.close} onClick={onClose} aria-label={closeLabel}>×</button>
      <button type="button" className={s.linkBack} onClick={onBack}>‹ {labels.basket}</button>
      <p className={s.summary} role="status">{message}</p>
      <span className={s.shopName}><bdi>{name}</bdi></span>
      <div className={s.modes}>
        {(["walking", "driving"] as const).map((item) => <button key={item} type="button" aria-pressed={mode === item} onClick={() => onMode(item)}>{labels[item]}</button>)}
      </div>
      {failed && <button type="button" className={s.route} onClick={() => onMode(mode)}>{labels.retry}</button>}
      <a className={s.nav} href={href} target="_blank" rel="noreferrer">{labels.google}</a>
    </section>
  );
}
