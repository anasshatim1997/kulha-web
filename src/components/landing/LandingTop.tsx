"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Map, ShoppingBag, User } from "lucide-react";
import { useSession } from "@/components/session/SessionProvider";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { localePath } from "@/lib/navigation";
import s from "./landing-top.module.css";

const NAV = {
  en: { links: ["Find baskets", "How it works", "For shops", "FAQ"], cta: "Find baskets", signIn: "Sign in", tabs: ["Home", "Baskets", "Map", "Account"] },
  fr: { links: ["Les paniers", "Comment ça marche", "Commerçants", "FAQ"], cta: "Voir les paniers", signIn: "Connexion", tabs: ["Accueil", "Paniers", "Carte", "Compte"] },
  ar: { links: ["السلال", "كيف تعمل", "للمتاجر", "أسئلة"], cta: "عرض السلال", signIn: "دخول", tabs: ["الرئيسية", "السلال", "الخريطة", "حسابي"] },
} as const;
const ICONS = [Home, ShoppingBag, Map, User];

export function LandingNav({ locale, spacer }: { locale: SiteLocale; spacer?: boolean }) {
  const t = NAV[locale];
  const pathname = usePathname();
  const { state } = useSession();
  const signedIn = state.status === "authenticated";
  const to = (path: string) => localePath(locale, path);
  const links = [to("/offers"), `${to("/")}#how`, to("/for-shops"), to("/faq")];
  const tabs = [to("/"), to("/offers"), to("/offers/map"), to("/account")];
  const on = (p: string) => (p === to("/") ? pathname === p || pathname === `${p}/` : pathname === p || pathname.startsWith(`${p}/`));
  const current = tabs.map((p, i) => [p, i] as const).filter(([p]) => on(p)).sort((a, b) => b[0].length - a[0].length)[0]?.[1];
  return (
    <>
      {spacer && <div className={s.spacer} aria-hidden="true" />}
      <nav data-kulha-nav="" className={s.bar}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Link href={to("/")} className={s.brand}><img src="/brand/kulha-app-icon.png" alt="" width={36} height={36} /><span>Kulha<b>!</b></span></Link>
        <div className={s.links}>{t.links.map((label, i) => <Link key={label} href={links[i]}>{label}</Link>)}</div>
        <div className={s.langs} dir="ltr">
          {(["fr", "en", "ar"] as const).map((l) => <a key={l} href={localePath(l, pathname)} lang={l} aria-current={l === locale || undefined}>{l === "ar" ? "ع" : l.toUpperCase()}</a>)}
        </div>
        <Link href={to(signedIn ? "/account" : "/login")} className={s.account}>{signedIn ? t.tabs[3] : t.signIn}</Link>
        <Link href={to("/offers")} className={s.cta}>{t.cta}</Link>
      </nav>
      <nav className={`${s.tabs}${pathname.includes("/offers/map") ? ` ${s.hide}` : ""}`}>
        {t.tabs.map((label, i) => { const Icon = ICONS[i]; return <Link key={label} href={tabs[i]} aria-current={i === current ? "page" : undefined}><Icon size={22} aria-hidden="true" />{label}</Link>; })}
      </nav>
    </>
  );
}
