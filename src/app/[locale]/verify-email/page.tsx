import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { VerifyEmailPanel } from "@/components/auth/VerifyEmailPanel";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { authCopy } from "@/lib/i18n/auth-copy";

const locales: SiteLocale[] = ["en", "ar"];
export function generateStaticParams() { return locales.map((locale) => ({ locale })); }
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!locales.includes(locale as SiteLocale)) return { title: "KULHA!" };
  return { title: authCopy[locale as SiteLocale].verify.readyTitle, robots: { index: false } };
}
export default async function LocalizedVerifyEmailPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!locales.includes(locale as SiteLocale)) notFound();
  return <Suspense><VerifyEmailPanel locale={locale as SiteLocale} /></Suspense>;
}
