import type { ReactNode } from "react";
import Link from "next/link";
import { AuthShell } from "./AuthShell";
import { authCopy } from "@/lib/i18n/auth-copy";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { localePath } from "@/lib/navigation";

type AuthMode = "login";

type AuthCardProps = {
  title: string;
  lead?: string;
  children: ReactNode;
  locale?: SiteLocale;
  mode?: AuthMode;
};

/** Sign-in and account recovery: a KULHA! welcome beside a focused form. (Sign-up has its own RegisterShell.) */
export function AuthCard({ title, lead, children, locale = "fr", mode }: AuthCardProps) {
  const copy = authCopy[locale];
  const panelTitle = mode === "login" ? copy.panelLoginTitle : copy.panelTitle;
  const panelLead = mode === "login" ? copy.panelLoginLead : copy.panelLead;

  return (
    <AuthShell locale={locale} heading={panelTitle} text={panelLead} points={copy.points} prompt={copy.merchantPrompt} cta={copy.merchantCta} href="/for-shops">
      {mode && (
        <nav className="auth-mode-switch" aria-label={copy.modeLogin}>
          <Link href={localePath(locale, "/login")} aria-current="page">{copy.modeLogin}</Link>
          <Link href={localePath(locale, "/register")}>{copy.modeRegister}</Link>
        </nav>
      )}
      <h1 id="auth-title">{title}</h1>
      {lead && <p>{lead}</p>}
      <div className="auth-form-content">{children}</div>
      <p className="auth-security-note">{copy.secureNote}</p>
    </AuthShell>
  );
}
