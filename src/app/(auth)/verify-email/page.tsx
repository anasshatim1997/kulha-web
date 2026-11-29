import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyEmailPanel } from "@/components/auth/VerifyEmailPanel";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { authCopy } from "@/lib/i18n/auth-copy";

export const metadata: Metadata = { title: authCopy.fr.verify.readyTitle, robots: { index: false } };

export default function VerifyEmailPage() {
  return <Suspense><VerifyEmailPanel locale={"fr" satisfies SiteLocale} /></Suspense>;
}
