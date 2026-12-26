import Link from "next/link";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import type { OfferSearch } from "@/lib/offers/public-api";
import { marketplaceCopy } from "@/lib/offers/marketplace-copy";
import { OfferCategoryNav } from "@/components/offers/OfferCategoryNav";
import { OfferLocationControl } from "@/components/offers/OfferLocationControl";
import { OfferSortSelect } from "@/components/offers/OfferSortSelect";
import { OfferMapButton } from "@/components/offers/OfferMapButton";
import styles from "./OfferListPage.module.css";

function offersPath(locale: SiteLocale) {
  return locale === "fr" ? "/offers" : `/${locale}/offers`;
}

function pickupHref(locale: SiteLocale, search: OfferSearch, range: { from: string; to: string }) {
  const query = new URLSearchParams();
  for (const key of ["q", "category", "maxPriceMinor", "city", "district", "sort", "size"] as const) {
    const value = search[key];
    if (value) query.set(key, value);
  }
  query.set("pickupFrom", range.from);
  query.set("pickupTo", range.to);
  if (search.availableOnly === "false") query.set("availableOnly", "false");
  query.set("page", "0");
  return `${offersPath(locale)}?${query.toString()}#kulha-offers-results`;
}

export function OffersToolbar({ locale, search, ranges, activePickup }: {
  locale: SiteLocale;
  search: OfferSearch;
  ranges: Record<"now" | "tonight" | "tomorrow", { from: string; to: string }>;
  activePickup?: "now" | "tonight" | "tomorrow";
}) {
  const t = marketplaceCopy(locale);
  return (
    <div className={styles.toolbar}>
      <div className={styles.toolbarIn}>
        <div className={styles.rowOne}>
          <div className={styles.pill}>
            <OfferLocationControl locale={locale} values={search} />
            <form action={offersPath(locale)} method="get" role="search" aria-label={t.search} className={styles.searchForm}>
              <label className="sr-only" htmlFor="offers-search">{t.search}</label>
              <input id="offers-search" name="q" type="search" defaultValue={search.q ?? ""} placeholder={t.searchPlaceholder} maxLength={80} dir="auto" />
              {(["category", "maxPriceMinor", "pickupFrom", "pickupTo", "city", "district", "sort", "size"] as const).map((key) => search[key] ? <input key={key} type="hidden" name={key} value={search[key]} /> : null)}
              <input type="hidden" name="availableOnly" value={search.availableOnly === "false" ? "false" : "true"} />
              <input type="hidden" name="page" value="0" />
              <button type="submit" aria-label={t.searchAction}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.6"/><path d="m16 16 4.2 4.2"/></svg><span className={styles.searchText}>{t.searchAction}</span></button>
            </form>
          </div>
          <div className={styles.pickupChips} role="group" aria-label={t.pickupNow}>
            <Link href={pickupHref(locale, search, ranges.now)} aria-current={activePickup === "now" ? "page" : undefined} className={activePickup === "now" ? styles.chipActive : styles.chip}>{t.pickupNow}</Link>
            <Link href={pickupHref(locale, search, ranges.tonight)} aria-current={activePickup === "tonight" ? "page" : undefined} className={activePickup === "tonight" ? styles.chipActive : styles.chip}>{t.pickupTonight}</Link>
            <Link href={pickupHref(locale, search, ranges.tomorrow)} aria-current={activePickup === "tomorrow" ? "page" : undefined} className={activePickup === "tomorrow" ? styles.chipActive : styles.chip}>{t.pickupTomorrow}</Link>
          </div>
          <div className={styles.viewSwitch} role="group" aria-label={locale === "ar" ? "طريقة العرض" : locale === "fr" ? "Mode d’affichage" : "View mode"}>
            <span aria-current="page" className={styles.viewActive}>{t.list}</span>
            <OfferMapButton locale={locale} mode="nearby" values={search} label={t.map} />
          </div>
        </div>
        <div className={styles.rowTwo}>
          <div className={styles.categoryRow}>
            <OfferCategoryNav locale={locale} search={search} />
          </div>
          <div className={styles.sortRow}>
            <OfferSortSelect locale={locale} values={search} />
          </div>
        </div>
      </div>
    </div>
  );
}
