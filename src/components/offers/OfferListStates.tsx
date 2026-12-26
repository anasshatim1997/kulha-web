import type { SiteLocale } from "@/lib/i18n/site-copy";
import { publicOfferCopy } from "@/lib/offers/public-copy";
import { marketplaceCopy } from "@/lib/offers/marketplace-copy";
import { CardSkeleton } from "@/components/offers/OfferCardSkeleton";
import styles from "./OfferListPage.module.css";
import loading from "./OfferLoading.module.css";
import grid from "./OfferProgressiveGrid.module.css";

export function OfferEmptyState({ locale, href, filtered = false, includeSoldOutHref }: {
  locale: SiteLocale;
  href?: string;
  filtered?: boolean;
  removeLastFilterHref?: string;
  includeSoldOutHref?: string;
}) {
  const t = publicOfferCopy(locale);
  const market = marketplaceCopy(locale);
  const resetHref = href ?? (locale === "fr" ? "/offers" : `/${locale}/offers`);
  return (
    <section className={styles.empty} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <div className={styles.emptyMark} aria-hidden="true">{filtered ? "⌕" : "🧺"}</div>
      <h2>{filtered ? t.noFilterResultsTitle : market.emptyTitle}</h2>
      <p>{filtered ? t.noFilterResultsLead : market.emptyBody}</p>
      <div className={styles.emptyActions}>
        {filtered && includeSoldOutHref && <a href={includeSoldOutHref}>{t.includeSoldOutRecovery}</a>}
        {href && <a className={styles.primaryAction} href={resetHref}>{market.allBaskets}</a>}
      </div>
    </section>
  );
}

export function OfferErrorState({ locale, href }: { locale: SiteLocale; href: string }) {
  const market = marketplaceCopy(locale);
  const [action, queryString = ""] = href.split("?", 2);
  const retryParams = new URLSearchParams(queryString.split("#", 1)[0] ?? "");
  return (
    <section className={styles.error} role="alert" lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <span className={styles.errorMark} aria-hidden="true">!</span>
      <h2>{market.errorTitle}</h2>
      <p>{market.errorBody}</p>
      <form action={action} method="get">
        {Array.from(retryParams.entries()).map(([key, value], index) => <input key={`${key}-${index}`} type="hidden" name={key} value={value} />)}
        <button type="submit">{market.retry}</button>
      </form>
    </section>
  );
}

const CATEGORY_CHIP_WIDTHS = [58, 104, 132, 72, 104, 160, 114, 72];
const CARD_COUNT = 12;

/** The loading footprint mirrors the real marketplace: tools, result count and live basket cards. */
export function OfferLoadingState({ locale, ticket = false }: { locale: SiteLocale; ticket?: boolean }) {
  const market = marketplaceCopy(locale);
  const copy = publicOfferCopy(locale);
  return (
    <div className={styles.page} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} aria-busy="true" aria-label={market.allBaskets}>
      <span className="sr-only" role="status">{copy.loading}</span>

      <div aria-hidden="true">
        <div className={styles.toolbar}>
          <div className={styles.toolbarIn}>
            <div className={styles.rowOne}>
              <div className={styles.pill}>
                <span className={loading.locWrap}><span className={`${loading.sk} ${loading.skLoc}`} /></span>
                <span className={`${loading.sk} ${loading.skQuery}`} />
                <span className={`${loading.sk} ${loading.skGo}`} />
              </div>
              <div className={styles.pickupChips}>
                {Array.from({ length: 3 }, (_, index) => <span className={`${loading.sk} ${loading.skChip}`} key={index} />)}
              </div>
              <div className={styles.viewSwitch}>
                {Array.from({ length: 2 }, (_, index) => <span className={`${loading.sk} ${loading.skChip}`} key={index} />)}
              </div>
            </div>
            <div className={styles.rowTwo}>
              <div className={styles.categoryRow}>
                <div className={loading.skCats}>
                  {CATEGORY_CHIP_WIDTHS.map((width, index) => <span className={`${loading.sk} ${loading.skCat}`} style={{ width }} key={index} />)}
                </div>
              </div>
              <div className={styles.sortRow}><span className={`${loading.sk} ${loading.skSort}`} /></div>
            </div>
          </div>
        </div>

        <div className={styles.resultsTitle}>
          <div className={loading.introTitle}>
            <span className={`${loading.sk} ${loading.skIntroKicker}`} />
            <span className={`${loading.sk} ${loading.skH2}`} />
          </div>
          <span className={`${loading.sk} ${loading.skCount}`} />
        </div>

        {ticket && <div className={styles.personalOrder}><span className={`${loading.sk} ${loading.skReservation}`} /></div>}

        <div className={styles.results}>
          <div className={loading.skRound}>
            <span className={`${loading.sk} ${loading.skRoute}`} />
            <span className={loading.skRoundText}><span className={`${loading.sk} ${loading.skRoundTitle}`} /><span className={`${loading.sk} ${loading.skRoundSub}`} /></span>
            <span className={`${loading.sk} ${loading.skRoundPrice}`} />
            <span className={`${loading.sk} ${loading.skRoundCta}`} />
          </div>
          <div className={grid.grid}>
            {Array.from({ length: CARD_COUNT }, (_, index) => <CardSkeleton key={index} />)}
            <span hidden />
          </div>
        </div>
      </div>
    </div>
  );
}
