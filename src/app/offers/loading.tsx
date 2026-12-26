import { cookies, headers } from "next/headers";
import { OfferLoadingState } from "@/components/offers/OfferListStates";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { hintReservesTicket, readBandHints } from "@/lib/offers/band-hints";

export default async function OffersLoading() {
  const [requestHeaders, jar] = await Promise.all([headers(), cookies()]);
  const headerLocale = requestHeaders.get("x-kulha-locale");
  const locale: SiteLocale = headerLocale === "ar" || headerLocale === "en" ? headerLocale : "fr";
  // Same cookie as the page, so the placeholder has the footprint of what is about to appear.
  return <OfferLoadingState locale={locale} ticket={hintReservesTicket(readBandHints(jar))} />;
}
