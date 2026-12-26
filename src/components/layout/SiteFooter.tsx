"use client";

import { usePathname } from "next/navigation";
import { useSession } from "@/components/session/SessionProvider";
import { isAdminWorkspacePath, isCustomerAccountPath, isMerchantWorkspacePath, localeFromPath, shouldUseCustomerWorkspace } from "@/lib/navigation";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { LandingFooter } from "./LandingFooter";


export function SiteFooter() {
  const pathname = usePathname();
  const { state } = useSession();
  const locale = localeFromPath(pathname) as SiteLocale;
  const isAuthPage = /\/(login|register|forgot-password|reset-password|verify-email)(\/|$)/.test(pathname);
  const isCustomerWorkspace = state.status === "authenticated" && shouldUseCustomerWorkspace(pathname, state.user.roles);
  if (isAuthPage || isMerchantWorkspacePath(pathname) || isAdminWorkspacePath(pathname) || isCustomerAccountPath(pathname) || isCustomerWorkspace) return null;

  return <LandingFooter locale={locale} />;
}
