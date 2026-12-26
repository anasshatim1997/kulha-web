"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import type { OfferSearch, PublicOffer, PublicOfferPage } from "@/lib/offers/public-api";
import { api } from "@/lib/api/client";
import { OfferCard } from "@/components/offers/OfferCard";
import { EveningRoundBanner } from "@/components/offers/EveningRoundBanner";
import { CardSkeleton } from "@/components/offers/OfferCardSkeleton";
import styles from "./OfferProgressiveGrid.module.css";

function queryForPage(search: OfferSearch, page: number, size: number): string {
  const params = new URLSearchParams();
  for (const key of ["q", "category", "maxPriceMinor", "pickupFrom", "pickupTo", "city", "district", "sort"] as const) {
    const value = search[key];
    if (value) params.set(key, value);
  }
  params.set("availableOnly", search.availableOnly === "false" ? "false" : "true");
  params.set("page", String(page));
  params.set("size", String(size));
  return params.toString();
}

function availableFirst(items: PublicOffer[]): PublicOffer[] {
  return [...items].sort((a, b) => Number(a.availableUnits <= 0) - Number(b.availableUnits <= 0));
}

const text = {
  fr: { showing: "Affichage de", of: "sur", baskets: "paniers", more: "Voir plus de paniers", loading: "Chargement…", error: "Impossible de charger la suite des paniers.", retry: "Réessayer" },
  en: { showing: "Showing", of: "of", baskets: "baskets", more: "Load more baskets", loading: "Loading…", error: "We couldn't load the next baskets.", retry: "Try again" },
  ar: { showing: "عرض", of: "من", baskets: "سلة", more: "عرض المزيد من السلال", loading: "جارٍ التحميل…", error: "تعذر تحميل بقية السلال.", retry: "إعادة المحاولة" },
} as const;

export function OfferProgressiveGrid({ locale, initialPage, search, initialPickupWindows, excludeIds = [], nowIso }: {
  locale: SiteLocale;
  initialPage: PublicOfferPage;
  search: OfferSearch;
  initialPickupWindows: Record<string, string>;
  /** Baskets already shown above (e.g. "Se termine bientôt"): kept out of this grid so nothing appears twice. */
  excludeIds?: readonly string[];
  /** Server time, so the evening round banner’s first client render matches the server HTML. */
  nowIso?: string;
}) {
  const labels = text[locale];
  const [items, setItems] = useState<PublicOffer[]>(() => availableFirst(initialPage.items));
  const [page, setPage] = useState(initialPage.page);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const loadingRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const hasMore = items.length < initialPage.total;
  const visible = useMemo(() => (excludeIds.length ? items.filter((item) => !excludeIds.includes(item.id)) : items), [excludeIds, items]);
  const summary = useMemo(() => `${labels.showing} ${items.length} ${labels.of} ${initialPage.total} ${labels.baskets}`, [initialPage.total, items.length, labels]);
  const hasActiveFilters = Boolean(search.q || search.category || search.maxPriceMinor || search.city || search.district || search.pickupFrom || search.pickupTo || search.availableOnly === "false");
  const showStory = initialPage.page === 0 && !hasActiveFilters && visible.length >= 3;
  // The evening round banner reads the first page only: baskets loaded later by scrolling must never reshuffle what it is showing.
  const tileOffers = useMemo(
    () => availableFirst(initialPage.items).filter((item) => !excludeIds.includes(item.id)),
    [excludeIds, initialPage.items],
  );

  const loadNext = useCallback(async () => {
    if (loadingRef.current || items.length >= initialPage.total) return;
    loadingRef.current = true;
    setLoading(true);
    setError(false);
    try {
      const nextPage = page + 1;
      const result = await api.get<PublicOfferPage>(`/offers?${queryForPage(search, nextPage, initialPage.size)}`);
      setItems((current) => {
        const known = new Set(current.map((item) => item.id));
        return availableFirst([...current, ...result.items.filter((item) => !known.has(item.id))]);
      });
      setPage(result.page);
    } catch {
      setError(true);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [initialPage.size, initialPage.total, items.length, page, search]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || loading || error) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) void loadNext();
    }, { rootMargin: "500px 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [error, hasMore, loadNext, loading]);

  return (
    <div className={styles.results} aria-busy={loading}>
      {showStory && <EveningRoundBanner locale={locale} offers={tileOffers} nowIso={nowIso} />}
      <div className={styles.grid}>
        {visible.map((offer, index) => (
          <OfferCard
            key={offer.id}
            id={showStory && index === 0 ? "offers-baskets-start" : undefined}
            offer={offer}
            locale={locale}
            pickupWindowOverride={initialPickupWindows[offer.id]}
            priority={index === 0}
            staggerIndex={index < 8 ? index : undefined}
            featured={false}
          />
        ))}
        {loading && Array.from({ length: 4 }, (_, index) => <CardSkeleton key={`sk-${index}`} />)}
      </div>
      {initialPage.total > 0 && (
        <div className={styles.progress}>
          <p aria-live="polite">{summary}</p>
          {hasMore && <button type="button" onClick={() => void loadNext()} disabled={loading}>{error ? labels.retry : labels.more}</button>}
        </div>
      )}
      {error && <div className={styles.error} role="alert"><span>{labels.error}</span><button type="button" onClick={() => void loadNext()} disabled={loading}>{labels.retry}</button></div>}
      <div ref={sentinelRef} className={styles.sentinel} aria-hidden="true" />
      {loading && <p className={styles.loading} role="status">{labels.loading}</p>}
    </div>
  );
}
