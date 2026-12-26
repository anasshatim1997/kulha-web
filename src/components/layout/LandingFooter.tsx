import Link from "next/link";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { localePath } from "@/lib/navigation";
import s from "./landing-footer.module.css";

const PATHS = [["/offers", "/offers/map", "/pickup-policy"], ["/merchant/apply", "/login"], ["/faq", "/contact", "/about"], ["/privacy", "/terms"]];
const COPY = {
  fr: [["Clients", "Les paniers", "Carte", "Retrait"], ["Commerces", "S’inscrire", "Connexion"], ["Aide", "Questions", "Contact", "À propos"], ["Légal", "Confidentialité", "Conditions"]],
  en: [["Customers", "Find baskets", "Map", "Pickup policy"], ["Shops", "Register", "Sign in"], ["Help", "Questions", "Contact", "About"], ["Legal", "Privacy", "Terms"]],
  ar: [["الزبناء", "السلال", "الخريطة", "الاستلام"], ["المتاجر", "التسجيل", "تسجيل الدخول"], ["المساعدة", "أسئلة", "اتصل بنا", "من نحن"], ["قانوني", "الخصوصية", "الشروط"]],
} as const;

export function LandingFooter({ locale }: { locale: SiteLocale }) {
  return (
    <footer className={s.footer} dir={locale === "ar" ? "rtl" : "ltr"}>
      <div className={s.grid}>
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <Link href={localePath(locale, "/")} className={s.brand}><img src="/brand/kulha-app-icon.png" alt="" width={44} height={44} /><span>Kulha<b>!</b></span></Link>
          <p><a href={localePath("fr", "/")}>Français</a> · <a href={localePath("ar", "/")}>العربية</a> · <a href={localePath("en", "/")}>English</a></p>
        </div>
        {COPY[locale].map(([title, ...labels], i) => (
          <nav key={title}><h3>{title}</h3>{labels.map((label, j) => <Link key={label} href={localePath(locale, PATHS[i][j])}>{label}</Link>)}</nav>
        ))}
      </div>
    </footer>
  );
}
