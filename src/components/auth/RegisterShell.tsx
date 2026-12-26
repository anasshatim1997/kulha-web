import type { ReactNode } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/layout/AuthShell";
import { authCopy } from "@/lib/i18n/auth-copy";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { localePath } from "@/lib/navigation";
import type { Audience } from "./register/useRegistration";
import styles from "./Register.module.css";

type Props = { audience: Audience; locale?: SiteLocale; title: string; lead?: string; children: ReactNode };


/**
 * Sign-up page frame, split 50 / 50: welcome panel on one half, the form on the other.
 * The customer and the shop owner each get their own welcome message and a link to the other path.
 */
export function RegisterShell({ audience, locale = "fr", title, lead, children }: Props) {
  const copy = authCopy[locale];
  const merchant = audience === "MERCHANT";
  const panel = merchant
    ? { badge: copy.merchantBadge, title: copy.merchantPanelTitle, lead: copy.merchantPanelLead, points: copy.merchantPoints, prompt: copy.customerPrompt, cta: copy.customerCta, href: "/register" }
    : { badge: copy.customerBadge, title: copy.panelRegisterTitle, lead: copy.panelRegisterLead, points: copy.points, prompt: copy.merchantPrompt, cta: copy.merchantCta, href: "/register/merchant" };

  return (
    <AuthShell locale={locale} heading={panel.title} text={panel.lead} points={panel.points} prompt={panel.prompt} cta={panel.cta} href={panel.href}>
          <h1 id="auth-title" className={styles.cardTitle}>{title}</h1>
          {lead && <p className={styles.cardLead}>{lead}</p>}
          <div className={styles.body}>{children}</div>
          <p className={styles.switch}>{copy.haveAccount} <Link href={localePath(locale, "/login")}>{copy.loginSubmit}</Link></p>
          <p className={styles.secure}>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3 5 6v5.5c0 4.2 2.9 7.6 7 9.5 4.1-1.9 7-5.3 7-9.5V6l-7-3Z" /><path d="m9 12 2.2 2.2L15.5 10" /></svg>
            <span>{copy.secureNote}</span>
          </p>
    </AuthShell>
  );
}

