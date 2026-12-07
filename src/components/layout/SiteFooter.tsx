"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSession } from "@/components/session/SessionProvider";
import { isAdminWorkspacePath, isCustomerAccountPath, isMerchantWorkspacePath, localeFromPath, localePath, shouldUseCustomerWorkspace } from "@/lib/navigation";
import { siteCopy, type SiteLocale } from "@/lib/i18n/site-copy";
import { Logo } from "./Logo";
import styles from "./SiteFooter.module.css";

const LANGUAGE_NAMES: Record<SiteLocale, string> = { fr: "FR", en: "EN", ar: "AR" };

export function SiteFooter() {
  const pathname = usePathname();
  const { state } = useSession();
  const locale = localeFromPath(pathname) as SiteLocale;
  const t = siteCopy[locale].footer;
  const cta = siteCopy[locale].cta;
  const isLandingPage = /^\/(?:en|ar)?\/?$/.test(pathname);
  const isAuthPage = /\/(login|register|forgot-password|reset-password|verify-email)(\/|$)/.test(pathname);
  const isCustomerWorkspace = state.status === "authenticated" && shouldUseCustomerWorkspace(pathname, state.user.roles);
  if (isAuthPage || isMerchantWorkspacePath(pathname) || isAdminWorkspacePath(pathname) || isCustomerAccountPath(pathname) || isCustomerWorkspace) return null;

  const columns = [
    { title: t.explore, links: [[t.how, "/how-it-works"], [t.categories, "/offers"], [t.shops, "/for-shops"]] },
    { title: t.brand, links: [[t.about, "/about"], [t.pickup, "/pickup-policy"]] },
    { title: t.help, links: [[t.faq, "/faq"], [t.contact, "/contact"]] },
    { title: t.legal, links: [[t.privacy, "/privacy"], [t.terms, "/terms"]] },
  ] as const;

  return (
    <footer className={\`site-footer \${styles.footer}\`} dir={locale === "ar" ? "rtl" : "ltr"}>
      {!isLandingPage && (
        <section className={styles.footerInvitation}>
          <div className={styles.invitationCopy}>
            <span className={styles.invitationKicker}>KULHA! · MAROC</span>
            <h2>{cta.title}</h2>
            <p>{cta.lead}</p>
            <Link href={localePath(locale, "/register")} className={styles.invitationButton}>
              {cta.primary}<span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div className={styles.invitationArt} aria-hidden="true">
            <span className={styles.invitationSun} />
            <span className={styles.invitationOrbit} />
            <Image src="/brand/kulha-bag.png" alt="" width={220} height={255} loading="eager" />
            <span className={styles.invitationSpark}>✳</span>
          </div>
        </section>
      )}
      <div className={styles.footerMain}>
        <div className={styles.footerBrand}>
          <Link href={localePath(locale, "/")} aria-label="Kulha! accueil"><Logo light size={38} /></Link>
          <p>{t.promise}</p>
          <span className={styles.footerMotto}>{locale === "ar" ? "أكل أفضل. هدر أقل. حيّ أقوى." : locale === "en" ? "Good food. Less waste. Stronger neighbourhoods." : "Du bon. Moins de gâchis. Un quartier plus vivant."}</span>
        </div>
        {columns.map((column) => <nav className={styles.footerColumn} key={column.title} aria-label={column.title}>
          <h3>{column.title}</h3>
          {column.links.map(([label, href]) => <Link href={localePath(locale, href)} key={href}>{label}<span aria-hidden="true">↗</span></Link>)}
        </nav>)}
      </div>
      <div className={styles.footerBottom}>
        <span>© {new Date().getFullYear()} KULHA! · Maroc</span>
        <nav className={styles.footerLanguages} aria-label={t.languages}>
          {(Object.keys(LANGUAGE_NAMES) as SiteLocale[]).map((language) => (
            <Link href={localePath(language, "/")} key={language} aria-current={language === locale ? "page" : undefined}>{LANGUAGE_NAMES[language]}</Link>
          ))}
        </nav>
        <span className={styles.footerMade}>{locale === "ar" ? "صُنع للحيّ" : locale === "en" ? "Made for the neighbourhood" : "Pensé pour le quartier"} <b aria-hidden="true">✳</b></span>
      </div>
    </footer>
  );
}
