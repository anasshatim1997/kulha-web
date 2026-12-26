import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CartPage } from "@/components/cart/CartPage";
import type { SiteLocale } from "@/lib/i18n/site-copy";

const locales: SiteLocale[] = ["fr", "en", "ar"];
const titles: Record<SiteLocale, string> = { fr: "Mon panier | KULHA!", en: "My basket | KULHA!", ar: "سلتي | KULHA!" };

export function generateStaticParams() { return locales.map((locale) => ({ locale })); }

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: titles[locales.includes(locale as SiteLocale) ? locale as SiteLocale : "fr"], robots: { index: false } };
}

export default async function LocalizedCartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!locales.includes(locale as SiteLocale)) notFound();
  return <CartPage locale={locale as SiteLocale} />;
}
