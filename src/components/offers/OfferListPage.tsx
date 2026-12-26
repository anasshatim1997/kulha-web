import { Suspense } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { listPublicOffers, type OfferSearch, type PublicOfferPage } from "@/lib/offers/public-api";
import { publicOfferCopy } from "@/lib/offers/public-copy";
import { marketplaceCopy } from "@/lib/offers/marketplace-copy";
import { OfferProgressiveGrid } from "@/components/offers/OfferProgressiveGrid";
import { OfferNearbyProvider } from "@/components/offers/OfferNearbyContext";
import { OfferNearbyResults } from "@/components/offers/OfferNearbyResults";
import { OfferActiveFilters } from "@/components/offers/OfferFilterBar";
import { OfferEmptyState, OfferErrorState } from "@/components/offers/OfferListStates";
import { OfferResultsProgress } from "@/components/offers/OfferResultsProgress";
import { EndingSection } from "@/components/offers/EndingSection";
import { BandTicket } from "@/components/offers/BandTicket";
import { ENDING_CARDS, endingSoon } from "@/lib/offers/band-data";
import { OffersToolbar } from "@/components/offers/OffersToolbar";
import { getCasablancaQuickPickupRanges } from "@/lib/time/casablanca";
import { formatPickupWindow } from "@/lib/offers/format";
import { localizedOfferPath } from "@/lib/offers/paths";
import { hintReservesTicket, type BandHints, DEFAULT_BAND_HINTS } from "@/lib/offers/band-hints";
import styles from "./OfferListPage.module.css";

function offersPath(locale: SiteLocale) {
  return localizedOfferPath(locale, "/offers");
}

function selectedPickup(search: OfferSearch, ranges: ReturnType<typeof getCasablancaQuickPickupRanges>) {
  return (Object.keys(ranges) as (keyof typeof ranges)[]).find((key) => {
    if (!search.pickupFrom || !search.pickupTo) return false;
    const fromDelta = Math.abs(Date.parse(search.pickupFrom) - Date.parse(ranges[key].from));
    const toDelta = Math.abs(Date.parse(search.pickupTo) - Date.parse(ranges[key].to));
    return Number.isFinite(fromDelta) && Number.isFinite(toDelta) && fromDelta <= 120_000 && toDelta <= 120_000;
  });
}

function recoveryHref(locale: SiteLocale, search: OfferSearch) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (value !== undefined && value !== "") query.set(key, value);
  }
  query.set("page", "0");
  return `${offersPath(locale)}?${query.toString()}`;
}

function safeList(search: OfferSearch): Promise<PublicOfferPage> {
  return Promise.resolve().then(() => listPublicOffers(search));
}

function pickupLabel(offer: PublicOfferPage["items"][number], locale: SiteLocale) {
  try { return formatPickupWindow(offer.pickupStart, offer.pickupEnd, locale); } catch { return marketplaceCopy(locale).reservationUnavailable; }
}

/**
 * /offers is the live shopping surface. Search, availability and real baskets lead;
 * brand storytelling belongs on the home page, not between customers and their orders.
 */
export async function OfferListPage({ locale, params, hints = DEFAULT_BAND_HINTS }: { locale: SiteLocale; params: Record<string, string | string[] | undefined>; hints?: BandHints }) {
  const t = publicOfferCopy(locale);
  const market = marketplaceCopy(locale);
  const search: OfferSearch = {
    ...Object.fromEntries(Object.entries(params).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value])) as OfferSearch,
    page: "0",
    size: "16",
    sort: typeof params.sort === "string" && params.sort ? params.sort : "pickup_end",
  };
  const ranges = getCasablancaQuickPickupRanges();
  const activePickup = selectedPickup(search, ranges);
  const filterQuery = { ...search, page: "0" };
  const narrowed = Boolean(search.q || search.category || search.maxPriceMinor || search.city || search.district || search.availableOnly === "false");
  const isFiltered = narrowed || Boolean(search.pickupFrom || search.pickupTo);
  const now = new Date();
  const loaded = await safeList(filterQuery).then(
    (page) => ({ page, error: false as const }),
    () => ({ page: undefined, error: true as const }),
  );

  const result: PublicOfferPage | undefined = loaded.page;
  const error = loaded.error;
  const initialPickupWindows = Object.fromEntries((result?.items ?? []).map((offer) => [
    offer.id,
    offer.pickupStart && offer.pickupEnd ? pickupLabel(offer, locale).replace(" · ", " ") : t.notProvided,
  ]));
  const total = result?.total ?? 0;
  const endingOffers = isFiltered || error ? [] : endingSoon(result?.items ?? [], now, ENDING_CARDS);
  const showEnding = endingOffers.length >= 2;
  const retryHref = recoveryHref(locale, search);
  const soldOutHref = recoveryHref(locale, { ...search, availableOnly: "false" });
  const hasPickupReminderHint = hintReservesTicket(hints);

  return (
    <div className={`offers-page ${styles.page}`} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <OfferNearbyProvider>
        <OffersToolbar locale={locale} search={search} ranges={ranges} activePickup={activePickup} />

        <div className={styles.resultsTitle}>
          <div>
            <span className={styles.kicker}>{t.resultsEyebrow}</span>
            <h1>{market.allBaskets}</h1>
          </div>
          {!error && result && (
            <p className={styles.count}>
              <strong><bdi dir="auto">{total.toLocaleString(locale === "fr" ? "fr-MA" : locale === "ar" ? "ar-MA" : "en-MA")}</bdi></strong>
              <span>{market.resultCount}</span>
            </p>
          )}
        </div>

        <div className={styles.personalOrder} data-reservation-reminder={hasPickupReminderHint ? "true" : undefined}>
          <BandTicket locale={locale} />
        </div>

        {showEnding && <EndingSection locale={locale} offers={endingOffers} />}

        <main className={styles.results} id="kulha-offers-results">
          <div id="offers-marketplace" className={styles.marketplaceAnchor}>
            <OfferNearbyResults locale={locale}>
              <OfferActiveFilters locale={locale} values={search} pickupRanges={ranges} total={error ? undefined : total}>
                <Suspense fallback={null}><OfferResultsProgress label={t.loading} /></Suspense>
              </OfferActiveFilters>
              {error ? (
                <OfferErrorState locale={locale} href={retryHref} />
              ) : result?.items.length ? (
                <OfferProgressiveGrid key={JSON.stringify(search)} locale={locale} initialPage={result} search={search} initialPickupWindows={initialPickupWindows} excludeIds={endingOffers.map((offer) => offer.id)} nowIso={now.toISOString()} />
              ) : (
                <OfferEmptyState locale={locale} href={isFiltered ? offersPath(locale) : undefined} filtered={isFiltered} includeSoldOutHref={search.availableOnly === "false" ? undefined : soldOutHref} />
              )}
            </OfferNearbyResults>
          </div>
        </main>
      </OfferNearbyProvider>
    </div>
  );
}
