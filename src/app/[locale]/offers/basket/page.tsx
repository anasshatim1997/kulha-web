import { redirect } from "next/navigation";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { localePath } from "@/lib/navigation";

const locales: SiteLocale[] = ["fr", "en", "ar"];

/** The first basket screen was replaced by the shared basket at /cart. Old links land there. */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(localePath(locales.includes(locale as SiteLocale) ? (locale as SiteLocale) : "fr", "/cart"));
}
