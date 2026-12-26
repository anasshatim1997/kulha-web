import type { SiteLocale } from "@/lib/i18n/site-copy";

export function OfferMapLoadingState({ locale }: { locale: SiteLocale }) {
  return <p role="status" style={{ padding: 32, textAlign: "center" }}>{locale === "ar" ? "جارٍ تحميل الخريطة…" : locale === "en" ? "Loading the map…" : "Chargement de la carte…"}</p>;
}
