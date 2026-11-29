import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { AuthCard } from "@/components/layout/AuthCard";
import type { SiteLocale } from "@/lib/i18n/site-copy";

const locales: SiteLocale[] = ["en", "ar"];
const copy = {
  en: { title: "Merchant sign in", lead: "Access your KULHA! merchant workspace" },
  ar: { title: "تسجيل دخول التاجر", lead: "ادخل إلى مساحة التاجر في كُلحا!" }
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!locales.includes(locale as SiteLocale)) return { title: "KULHA!" };
  return { title: copy[locale as "en" | "ar"].title, robots: { index: false } };
}

export default async function LocalizedMerchantLoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!locales.includes(locale as SiteLocale)) notFound();
  const t = copy[locale as "en" | "ar"];
  return (
    <AuthCard locale={locale as SiteLocale} mode="login" merchantOnly title={t.title} lead={t.lead}>
      <Suspense>
        <LoginForm locale={locale as SiteLocale} defaultNext="/merchant/apply" />
      </Suspense>
    </AuthCard>
  );
}
