import type { SiteLocale } from "@/lib/i18n/site-copy";
import { getPublicOffer, listPublicOffers, type PublicOffer, type PublicOfferDetail } from "@/lib/offers/public-api";
import { publicOfferCopy } from "@/lib/offers/public-copy";
import { OfferDetail } from "@/components/offers/OfferDetail";

/** Up to six other baskets worth a look: open ones near the same city first, topped up from everywhere if needed. */
async function loadRelated(offer: PublicOfferDetail): Promise<PublicOffer[]> {
  const pick = (items: PublicOffer[]) => items.filter((other) => other.id !== offer.id && other.availableUnits > 0);
  try {
    const base = { page: "0", size: "10", sort: "pickup_end", availableOnly: "true" };
    const local = offer.merchant.city ? pick((await listPublicOffers({ ...base, city: offer.merchant.city })).items) : [];
    if (local.length >= 4) return local.slice(0, 6);
    const everywhere = pick((await listPublicOffers(base)).items);
    const seen = new Set(local.map((other) => other.id));
    return [...local, ...everywhere.filter((other) => !seen.has(other.id))].slice(0, 6);
  } catch {
    return [];
  }
}

export async function OfferDetailPage({ locale, id }: { locale: SiteLocale; id: string }) {
  let offer: Awaited<ReturnType<typeof getPublicOffer>>;
  try {
    offer = await getPublicOffer(id);
  } catch {
    const t = publicOfferCopy(locale);
    return (
      <div className="kulha-detail-unavailable" role="alert" lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
        <p>{t.unavailable}</p>
        <a href={locale === "fr" ? "/offers" : `/${locale}/offers`}>{t.back}</a>
      </div>
    );
  }
  const related = await loadRelated(offer);
  return <div className="kulha-offer-detail-page" lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}><OfferDetail offer={offer} locale={locale} related={related} /></div>;
}
