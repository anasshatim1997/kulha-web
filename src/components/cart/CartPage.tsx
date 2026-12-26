"use client";

import { casablancaTimeZone } from "@/lib/time/casablanca";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { api } from "@/lib/api/client";
import { cartCopy } from "@/lib/cart/cart-copy";
import { buildTimeline, cartTotals, sharedWindow, type CartItem } from "@/lib/cart/cart-utils";
import { formatMad, formatPickupWindow, parsePickupInstant } from "@/lib/offers/format";
import { offerCategoryLabel } from "@/lib/offers/public-copy";
import { localePath } from "@/lib/navigation";
import { clearReservationAttempt, getOrCreateReservationAttempt } from "@/lib/reservations/idempotency";
import type { Reservation, ReservationAvailability } from "@/lib/reservations/types";
import { useSession } from "@/components/session/SessionProvider";
import { useCart } from "./CartProvider";
import styles from "./CartPage.module.css";

type ItemStatus = "idle" | "checking" | "ok" | "soldout" | "expired" | "changed" | "working" | "done" | "failed";
type OfferSnapshot = { availableUnits: number; priceMinor: number; originalPriceMinor: number | null; pickupStart: string; pickupEnd: string };

function sessionStorageOrNull(): Storage | null {
  try { return window.sessionStorage; } catch { return null; }
}

function clock(ms: number, locale: SiteLocale): string {
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-MA" : locale === "ar" ? "ar-MA" : "en-GB", {
    timeZone: casablancaTimeZone(ms), hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(new Date(ms));
}

function hourLabel(ms: number, locale: SiteLocale): string {
  return clock(ms, locale).slice(0, 2).replace(/^0/, "") + (locale === "en" ? ":00" : "h");
}

function windowLabel(item: CartItem, locale: SiteLocale): string {
  try { return formatPickupWindow(item.pickupStart, item.pickupEnd, locale); } catch { return ""; }
}

export function CartPage({ locale }: { locale: SiteLocale }) {
  const t = cartCopy(locale);
  const router = useRouter();
  const { state } = useSession();
  const { items, ready, remove, replace } = useCart();
  const [status, setStatus] = useState<Record<string, ItemStatus>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [partial, setPartial] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const [checkedKey, setCheckedKey] = useState("");

  const isCustomer = state.status === "authenticated" && state.user.roles.includes("CUSTOMER");
  const idsKey = items.map((item) => item.offerId).join(",");

  // The clock the timeline is drawn against is refreshed whenever the set of baskets changes.
  useEffect(() => {
    const refresh = window.setTimeout(() => setNow(Date.now()), 0);
    return () => window.clearTimeout(refresh);
  }, [idsKey]);

  // The moment the set of baskets changes (or the basket first loads), every one of them is "checking" until the
  // re-check below answers. Adjusted while rendering instead of in the effect, so no stale status is ever painted.
  const checkKey = ready ? idsKey : "";
  if (checkedKey !== checkKey) {
    setCheckedKey(checkKey);
    if (checkKey) {
      setStatus((prev) => Object.fromEntries(items.map((item) => [item.offerId, prev[item.offerId] === "done" ? "done" : "checking"])));
    }
  }

  // Re-check each basket against the public offer API so nothing stale is confirmed.
  useEffect(() => {
    if (!ready || !idsKey) return;
    let active = true;
    const snapshotItems = items;
    void Promise.all(snapshotItems.map(async (item): Promise<[string, ItemStatus, OfferSnapshot | null]> => {
      try {
        const response = await fetch(`/api/bff/offers/${encodeURIComponent(item.offerId)}`, { headers: { Accept: "application/json" } });
        if (response.status === 404) return [item.offerId, "soldout", null];
        if (!response.ok) return [item.offerId, "ok", null];
        const offer = await response.json() as OfferSnapshot;
        let ended = false;
        try { ended = parsePickupInstant(offer.pickupEnd).getTime() <= Date.now(); } catch { ended = false; }
        if (ended) return [item.offerId, "expired", offer];
        if (offer.availableUnits <= 0) return [item.offerId, "soldout", offer];
        if (offer.priceMinor !== item.priceMinor) return [item.offerId, "changed", offer];
        return [item.offerId, "ok", offer];
      } catch {
        return [item.offerId, "ok", null];
      }
    })).then((results) => {
      if (!active) return;
      setStatus((prev) => ({ ...prev, ...Object.fromEntries(results.map(([id, s]) => [id, prev[id] === "done" ? "done" : s])) }));
      const updates = new Map(results.filter(([, s, o]) => s === "changed" && o).map(([id, , o]) => [id, o as OfferSnapshot]));
      if (updates.size) {
        replace(snapshotItems.map((item) => {
          const next = updates.get(item.offerId);
          return next ? { ...item, priceMinor: next.priceMinor, originalPriceMinor: next.originalPriceMinor, availableUnits: next.availableUnits } : item;
        }));
      }
    });
    return () => { active = false; };
    // The check runs when the set of baskets changes, not on every price update it causes itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, idsKey]);

  const blocked = (id: string) => status[id] === "soldout" || status[id] === "expired";
  const payable = items.filter((item) => !blocked(item.offerId) && status[item.offerId] !== "done");
  const totals = useMemo(() => cartTotals(payable), [payable]);
  const shared = payable.length > 1 ? sharedWindow(payable) : null;
  const timeline = useMemo(() => (now === null ? null : buildTimeline(payable, now)), [payable, now]);

  async function reserveOne(item: CartItem, range: { start: number; end: number } | null): Promise<{ ok: true; reference: string } | { ok: false; reason: "unavailable" | "changed" | "failed" }> {
    let availability: ReservationAvailability;
    try {
      availability = await api.get<ReservationAvailability>(`/reservations/availability?offerId=${encodeURIComponent(item.offerId)}&quantity=1`);
    } catch {
      return { ok: false, reason: "unavailable" };
    }
    if (availability.availableUnits <= 0 || !availability.slots.length || availability.totalPriceMinor === null) return { ok: false, reason: "unavailable" };
    if (availability.totalPriceMinor !== item.priceMinor) {
      replace(items.map((entry) => entry.offerId === item.offerId ? { ...entry, priceMinor: availability.totalPriceMinor as number, originalPriceMinor: availability.originalTotalPriceMinor ?? entry.originalPriceMinor } : entry));
      return { ok: false, reason: "changed" };
    }
    const preferred = range
      ? availability.slots.find((slot) => {
        try { return parsePickupInstant(slot.start).getTime() < range.end && parsePickupInstant(slot.end).getTime() > range.start; } catch { return false; }
      })
      : undefined;
    const slot = preferred ?? availability.slots[0];
    const payload = { offerId: item.offerId, quantity: 1, pickupStart: slot.start, pickupEnd: slot.end };
    const attempt = getOrCreateReservationAttempt(sessionStorageOrNull(), item.offerId, JSON.stringify(payload));
    try {
      const created = await api.post<Reservation>("/reservations", payload, { headers: { "Idempotency-Key": attempt.key } });
      if (!created?.reference) return { ok: false, reason: "failed" };
      try { const storage = sessionStorageOrNull(); if (storage) clearReservationAttempt(storage, item.offerId); } catch { /* a finished reservation must not fail on storage */ }
      return { ok: true, reference: created.reference };
    } catch {
      return { ok: false, reason: "failed" };
    }
  }

  async function confirm() {
    if (busy || !payable.length) return;
    setBusy(true);
    setPartial(false);
    setErrors({});
    const range = payable.length > 1 ? sharedWindow(payable) : null;
    const references: string[] = [];
    let failures = 0;
    for (const item of payable) {
      setStatus((prev) => ({ ...prev, [item.offerId]: "working" }));
      const result = await reserveOne(item, range);
      if (result.ok) {
        references.push(result.reference);
        setStatus((prev) => ({ ...prev, [item.offerId]: "done" }));
        remove(item.offerId);
      } else {
        failures += 1;
        setStatus((prev) => ({ ...prev, [item.offerId]: result.reason === "changed" ? "changed" : result.reason === "unavailable" ? "soldout" : "failed" }));
        if (result.reason !== "changed") setErrors((prev) => ({ ...prev, [item.offerId]: result.reason === "unavailable" ? t.unavailable : t.failed }));
      }
    }
    setBusy(false);
    if (references.length && !failures) {
      window.dispatchEvent(new Event("kulha:navigation-start"));
      router.replace(references.length === 1
        ? localePath(locale, "/reservations/confirmed/" + encodeURIComponent(references[0]))
        : localePath(locale, "/reservations"));
    } else if (references.length) {
      setPartial(true);
    }
  }

  const offersHref = localePath(locale, "/offers");
  const loginHref = `${localePath(locale, "/login")}?next=${encodeURIComponent(localePath(locale, "/cart"))}`;

  if (ready && !items.length) {
    return (
      <div className={styles.page} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
        <div className={styles.inner}>
          <div className={styles.emptyCard}>
            <h1>{t.empty}</h1>
            <p>{t.emptyHint}</p>
            <Link className={styles.primary} href={offersHref}>{t.browse}</Link>
          </div>
        </div>
      </div>
    );
  }

  const confirmLabel = payable.length > 1 ? t.confirmMany.replace("{count}", String(payable.length)) : t.confirmOne;

  return (
    <div className={styles.page} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <div className={styles.inner}>
        <div className={styles.topRow}>
          <Link href={offersHref} className={styles.back}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={styles.flip}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
            {t.continueShopping}
          </Link>
        </div>

        <div className={styles.layout}>
          <div>
            <h1 className={styles.title}>{t.basket}</h1>
            <p className={styles.sub}>{t.subtitle.replace("{count}", String(items.length))}</p>
            <ol className={styles.steps} aria-label={t.recap}>
              <li className={styles.on}><b>1</b>{t.stepBasket}</li><li className={styles.sep} aria-hidden="true" />
              <li><b>2</b>{t.stepConfirm}</li><li className={styles.sep} aria-hidden="true" />
              <li><b>3</b>{t.stepQr}</li>
            </ol>

            <ul className={styles.items}>
              {items.map((item) => {
                const s = status[item.offerId] ?? "idle";
                const hasRef = item.originalPriceMinor !== null && item.originalPriceMinor > item.priceMinor;
                const note = errors[item.offerId]
                  ?? (s === "soldout" ? t.unavailable : s === "expired" ? t.unavailable : s === "changed" ? t.priceChanged.replace("{price}", formatMad(item.priceMinor, locale)) : s === "checking" ? t.checking : s === "working" ? t.working : null);
                return (
                  <li key={item.offerId} className={`${styles.item} ${blocked(item.offerId) ? styles.blocked : ""}`}>
                    <span className={styles.thumb} aria-hidden="true">
                      {item.imageUrl
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={item.imageUrl} alt="" loading="lazy" decoding="async" />
                        : <svg viewBox="0 0 52 52"><path d="M12 22h28l-3 21H15l-3-21Z" /><path d="M18 22v-5a8 8 0 0 1 16 0v5M19 29h14M20 35h12" /></svg>}
                    </span>
                    <div className={styles.itemBody}>
                      <h2><bdi dir="auto">{item.merchantName}</bdi></h2>
                      <p><bdi dir="auto">{item.title}</bdi> · {offerCategoryLabel(locale, item.category)}</p>
                      <p className={styles.when}>{windowLabel(item, locale)}</p>
                      {note && <p className={s === "checking" || s === "working" ? styles.info : styles.warn} role={s === "checking" || s === "working" ? "status" : "alert"}>{note}</p>}
                    </div>
                    <div className={styles.itemPrice}>
                      <b><bdi>{formatMad(item.priceMinor, locale)}</bdi></b>
                      {hasRef && <del><bdi>{formatMad(item.originalPriceMinor as number, locale)}</bdi></del>}
                      <button type="button" className={styles.remove} disabled={busy} onClick={() => remove(item.offerId)}>{t.remove}</button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Link href={offersHref} className={styles.addMore}>{t.addAnother}</Link>

            {timeline && payable.length > 0 && (
              <section className={styles.timeline} aria-labelledby="slot-title">
                <h2 id="slot-title">{t.slotTitle}</h2>
                <p>{payable.length > 1 ? (shared ? t.slotLead.replace("{from}", clock(shared.start, locale)).replace("{to}", clock(shared.end, locale)) : t.slotNone) : windowLabel(payable[0], locale)}</p>
                <div className={styles.axis} role="img" aria-label={t.slotTitle}>
                  <div className={styles.grid} />
                  {timeline.shared && payable.length > 1 && <div className={styles.shared} style={{ insetInlineStart: `${timeline.shared.left}%`, inlineSize: `${timeline.shared.width}%` }} />}
                  {timeline.nowLeft !== null && <div className={styles.now} style={{ insetInlineStart: `${timeline.nowLeft}%` }} data-label={t.now} />}
                  {timeline.bars.map((bar, index) => {
                    const item = payable.find((entry) => entry.offerId === bar.offerId) as CartItem;
                    return <div key={bar.offerId} className={styles.bar} style={{ insetInlineStart: `${bar.left}%`, inlineSize: `${bar.width}%`, insetBlockStart: `${14 + index * 46}px` }}><bdi dir="auto">{item.merchantName}</bdi></div>;
                  })}
                  <div className={styles.ticks}>{timeline.hours.map((hour) => <span key={hour}>{hourLabel(hour, locale)}</span>)}</div>
                </div>
              </section>
            )}
          </div>

          <aside className={styles.summary} aria-label={t.recap}>
            <h2>{t.recap}</h2>
            {payable.map((item) => <div key={item.offerId} className={styles.line}><span><bdi dir="auto">{item.merchantName}</bdi></span><span><bdi>{formatMad(item.priceMinor, locale)}</bdi></span></div>)}
            {totals.savingsMinor > 0 && <div className={styles.line}><span>{t.merchantPrice}</span><span><bdi>{formatMad(totals.regularMinor, locale)}</bdi></span></div>}
            {totals.savingsMinor > 0 && <div className={`${styles.line} ${styles.save}`}><span>{t.savings}</span><span><bdi>{formatMad(totals.savingsMinor, locale)}</bdi></span></div>}
            <div className={styles.total}><span>{t.total}</span><b><bdi>{formatMad(totals.totalMinor, locale)}</bdi></b></div>

            {state.status === "loading" ? null : isCustomer ? (
              <button type="button" className={styles.confirm} disabled={busy || !payable.length} onClick={() => void confirm()}>
                <span className={styles.confirmIcon} aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></span>
                {busy ? t.working : confirmLabel}
              </button>
            ) : (
              <div className={styles.login}>
                <p>{t.loginNeeded}</p>
                <Link className={styles.primary} href={loginHref}>{t.login}</Link>
              </div>
            )}
            {partial && <p className={styles.warn} role="alert">{t.partial}</p>}
            <ul className={styles.ok}>
              <li>{t.amountConfirmed}</li>
              <li>{t.qrInReservations}</li>
              <li>{t.onlyAfterConfirm}</li>
            </ul>
          </aside>
        </div>
      </div>
    </div>
  );
}
