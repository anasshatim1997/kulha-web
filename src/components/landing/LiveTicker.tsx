import Link from "next/link";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { localePath } from "@/lib/navigation";
import { listPublicOffers } from "@/lib/offers/public-api";
import { getMadPriceDisplayParts } from "@/lib/offers/price-display";
import s from "./live-ticker.module.css";

/** Real baskets scrolling under the hero. Renders nothing when there are too few to be worth it. */
export async function LiveTicker({ locale }: { locale: SiteLocale }) {
  const offers = await listPublicOffers({ size: "12" }).then((page) => page.items).catch(() => []);
  if (offers.length < 4) return null;
  return (
    <div className={s.ticker} dir="ltr">
      <div className={s.track}>
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1 || undefined}>
            {offers.map((offer) => (
              <li key={offer.id} dir={locale === "ar" ? "rtl" : "ltr"}>
                <Link href={localePath(locale, `/offers/${offer.id}`)} tabIndex={copy === 1 ? -1 : undefined}>
                  <bdi dir="auto">{offer.title}</bdi>
                  <strong>{getMadPriceDisplayParts(offer.priceMinor, locale).full}</strong>
                  <small><bdi dir="auto">{offer.merchant.city}</bdi></small>
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
