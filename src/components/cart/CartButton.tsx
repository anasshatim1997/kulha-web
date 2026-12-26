"use client";

import { casablancaTimeZone } from "@/lib/time/casablanca";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { cartCopy } from "@/lib/cart/cart-copy";
import { sharedWindow } from "@/lib/cart/cart-utils";
import { formatMad, formatPickupWindow } from "@/lib/offers/format";
import { localePath } from "@/lib/navigation";
import { useCart } from "./CartProvider";
import { CART_ADDED_EVENT } from "./fly-to-cart";
import styles from "./CartButton.module.css";

function timeLabel(ms: number, locale: SiteLocale): string {
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-MA" : locale === "ar" ? "ar-MA" : "en-GB", {
    timeZone: casablancaTimeZone(ms), hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(new Date(ms));
}

function windowLabel(start: string, end: string, locale: SiteLocale): string {
  try { return formatPickupWindow(start, end, locale); } catch { return ""; }
}

export function CartButton({ locale }: { locale: SiteLocale }) {
  const t = cartCopy(locale);
  const { items, totals, remove, ready } = useCart();
  const [open, setOpen] = useState(false);
  // Counts the baskets that have just landed here: a new key restarts the badge's pop.
  const [landed, setLanded] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const count = items.length;

  useEffect(() => {
    const onLanded = () => setLanded((value) => value + 1);
    window.addEventListener(CART_ADDED_EVENT, onLanded);
    return () => window.removeEventListener(CART_ADDED_EVENT, onLanded);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onPointer); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const shared = items.length > 1 ? sharedWindow(items) : null;
  const cartHref = localePath(locale, "/cart");

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        type="button"
        className={`${styles.trigger} ${open ? styles.triggerOpen : ""}`}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${t.basket}${ready ? `, ${count}` : ""}`}
        onClick={() => setOpen((value) => !value)}
      >
        <span className={styles.icon} aria-hidden="true" data-cart-target="">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8h12l-1 12H7L6 8Z" /><path d="M9 8a3 3 0 0 1 6 0" /></svg>
          {count > 0 && <i key={landed} className={`${styles.badge}${landed > 0 ? ` ${styles.badgePop}` : ""}`}>{count}</i>}
        </span>
        <span className={styles.text}>
          <strong>{t.basket}</strong>
          {count > 0 && <small><bdi>{formatMad(totals.totalMinor, locale)}</bdi></small>}
        </span>
      </button>

      {open && (
        <div className={styles.panel} id={panelId} role="region" aria-label={t.basket}>
          <div className={styles.head}>
            <h2>{t.basket}</h2>
            {count > 0 && <span>{t.count.replace("{count}", String(count))}</span>}
          </div>
          {count === 0 ? (
            <div className={styles.empty}>
              <p>{t.empty}</p>
              <span>{t.emptyHint}</span>
            </div>
          ) : (
            <>
              <ul className={styles.list}>
                {items.map((item) => (
                  <li key={item.offerId} className={styles.item}>
                    <div className={styles.itemText}>
                      <b><bdi dir="auto">{item.merchantName}</bdi></b>
                      <span><bdi dir="auto">{item.title}</bdi></span>
                      <span><bdi>{windowLabel(item.pickupStart, item.pickupEnd, locale)}</bdi></span>
                    </div>
                    <div className={styles.itemPrice}>
                      <b><bdi>{formatMad(item.priceMinor, locale)}</bdi></b>
                      {item.originalPriceMinor !== null && item.originalPriceMinor > item.priceMinor && <del><bdi>{formatMad(item.originalPriceMinor, locale)}</bdi></del>}
                    </div>
                    <button type="button" className={styles.remove} aria-label={`${t.remove}: ${item.title}`} onClick={() => remove(item.offerId)}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
                    </button>
                  </li>
                ))}
              </ul>
              {items.length > 1 && (
                <p className={shared ? styles.shared : styles.noShared}>
                  {shared
                    ? t.shared.replace("{from}", timeLabel(shared.start, locale)).replace("{to}", timeLabel(shared.end, locale))
                    : t.noOverlap}
                </p>
              )}
              <dl className={styles.totals}>
                {totals.savingsMinor > 0 && <div><dt>{t.merchantPrice}</dt><dd><bdi>{formatMad(totals.regularMinor, locale)}</bdi></dd></div>}
                {totals.savingsMinor > 0 && <div className={styles.save}><dt>{t.savings}</dt><dd><bdi>{formatMad(totals.savingsMinor, locale)}</bdi></dd></div>}
                <div className={styles.grand}><dt>{t.total}</dt><dd><bdi>{formatMad(totals.totalMinor, locale)}</bdi></dd></div>
              </dl>
              <Link href={cartHref} className={styles.go} onClick={() => setOpen(false)}>{t.viewCart}</Link>
              <p className={styles.note}>{t.notReserved}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
