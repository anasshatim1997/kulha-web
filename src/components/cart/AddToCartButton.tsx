"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { cartCopy } from "@/lib/cart/cart-copy";
import type { CartItem } from "@/lib/cart/cart-utils";
import { localePath } from "@/lib/navigation";
import { useCart } from "./CartProvider";
import { flyToCart } from "./fly-to-cart";
import styles from "./AddToCartButton.module.css";

type Variant = "card" | "detail" | "round";

const plus = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>;
const check = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;

export function AddToCartButton({ item, locale, variant = "card", className = "" }: { item: CartItem; locale: SiteLocale; variant?: Variant; className?: string }) {
  const t = cartCopy(locale);
  const cart = useCart();
  const [message, setMessage] = useState<string | null>(null);
  // True for a moment after the press, so only a basket added right now plays the "turns green" animation, never one already there on load.
  const [fresh, setFresh] = useState(false);
  const freshTimer = useRef<number | null>(null);
  useEffect(() => () => { if (freshTimer.current !== null) window.clearTimeout(freshTimer.current); }, []);
  const inCart = cart.has(item.offerId);
  const cartHref = localePath(locale, "/cart");
  const classes = `${styles.btn} ${variant === "detail" ? styles.detail : variant === "round" ? styles.round : ""} ${className}`.trim();

  if (inCart) {
    return (
      <Link href={cartHref} className={`${classes} ${styles.added}${fresh ? ` ${styles.fresh}` : ""}`} aria-label={`${item.title}: ${t.inBasket}`}>
        <span className={styles.bi} aria-hidden="true">{check}</span>
        {variant !== "round" && <span>{variant === "detail" ? t.inBasket : t.added}</span>}
      </Link>
    );
  }
  const label = variant === "detail" ? t.addToBasket : t.add;
  const add = (event: MouseEvent<HTMLButtonElement>) => {
    const status = cart.add(item);
    setMessage(status === "full" ? t.full : null);
    if (status !== "added") return;
    // The photo of the basket leaves the button and lands in the header basket; the button itself turns green in place.
    flyToCart(event.currentTarget, { imageUrl: item.imageUrl });
    setFresh(true);
    if (freshTimer.current !== null) window.clearTimeout(freshTimer.current);
    freshTimer.current = window.setTimeout(() => { setFresh(false); freshTimer.current = null; }, 1200);
  };
  return (
    <>
      <button
        type="button"
        className={classes}
        aria-label={variant === "round" ? `${t.addToBasket}: ${item.title}` : undefined}
        onClick={add}
        data-cart-fly=""
      >
        <span className={styles.bi} aria-hidden="true">{plus}</span>
        {variant !== "round" && <span>{label}</span>}
      </button>
      <span className={styles.msg} role="status" aria-live="polite">{message}</span>
    </>
  );
}
