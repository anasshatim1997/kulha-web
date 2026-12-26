import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { BrandBag } from "@/components/landing/BrandBag";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { localePath } from "@/lib/navigation";
import s from "./auth-shell.module.css";

type Props = { locale: SiteLocale; heading: string; text: string; points: readonly string[]; prompt: string; cta: string; href: string; children: ReactNode };

export function AuthShell({ locale, heading, text, points, prompt, cta, href, children }: Props) {
  return (
    <div className={s.page} dir={locale === "ar" ? "rtl" : "ltr"} lang={locale === "ar" ? "ar-MA" : locale}>
      <Link href={localePath(locale, "/")} className={s.brand}><Image src="/brand/kulha-app-icon.png" alt="" width={36} height={36} /><span>Kulha<b>!</b></span></Link>
      <aside className={s.aside}>
        <h2>{heading}</h2>
        <p>{text}</p>
        <ul>{points.map((point) => <li key={point}>✓ {point}</li>)}</ul>
        {(["bakery", "meals"] as const).map((art) => <Image key={art} className={`${s.float} ${s[art]}`} src={`/landing/art-${art}.webp`} alt="" width={600} height={360} sizes="190px" />)}
        <div className={s.bag}><BrandBag variant="intro" sizes="340px" sunColor="rgb(253 190 46 / .3)" /></div>
        <p>{prompt} <Link href={localePath(locale, href)}>{cta}</Link></p>
      </aside>
      <section className={s.side} aria-labelledby="auth-title"><div className={s.card}>{children}</div></section>
    </div>
  );
}
