import Image from "next/image";
import type { CSSProperties } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { landingCopy } from "@/lib/i18n/landing-copy";
import { localePath } from "@/lib/navigation";
import { BrandBag } from "@/components/landing/BrandBag";
import shared from "./shared.module.css";
import styles from "./hero.module.css";


const HERO = {
  en: { title: ["Don’t", "bin it.", "Kulha"], lead: "Bakeries, cafés and grocers fill baskets with what hasn’t sold today, at a lower price. Reserve yours, pick it up, pay at the shop.", cta: "Show baskets", example: "example", place: "A basket, a shop, a product…", locate: "Use my location", shop: "I have a shop" },
  fr: { title: ["Ne jetez", "rien.", "Kulha"], lead: "Boulangeries, cafés et épiceries mettent en panier les invendus du jour, à prix réduit. Réservez, passez le prendre, payez sur place.", cta: "Voir les paniers", example: "exemple", place: "Un panier, un commerce, un produit…", locate: "Utiliser ma position", shop: "J’ai un commerce" },
  ar: { title: ["لا ترمِه.", "كولها"], lead: "تجمع المخابز والمقاهي ومحلات البقالة ما لم يُبع اليوم في سلال بسعر أقل. احجز سلتك، استلمها وادفع في المتجر.", cta: "عرض السلال", example: "مثال", place: "سلة، متجر أو منتج…", locate: "استخدم موقعي", shop: "لدي متجر" },
} as const;

const PROOF = {
  en: ["Pay at the shop", "Free cancellation before pickup", "Checked shops"],
  fr: ["Paiement sur place", "Annulation gratuite avant le créneau", "Commerces vérifiés"],
  ar: ["الدفع في المتجر", "إلغاء مجاني قبل الاستلام", "متاجر مُراجَعة"],
} as const;
const CITIES = [["Casablanca", "الدار البيضاء"], ["Rabat", "الرباط"], ["Marrakech", "مراكش"], ["Tanger", "طنجة"], ["Fès", "فاس"], ["Agadir", "أكادير"]] as const;

const PEEKS = [
  { src: "/landing/art-bakery.webp", x: -44, y: 34, rot: -9 },
  { src: "/landing/art-meals.webp", x: 45, y: 32, rot: 8 },
  { src: "/landing/art-produce.webp", x: 38, y: -24, rot: -4 },
] as const;

/**
 * First screen. Everything here is server-rendered; the entrance is pure CSS and starts when LandingLoadGate marks the
 * page ready (the global `[data-landing-ready="false"]` rule keeps animations paused until then).
 */
export function HeroSection({ locale }: { locale: SiteLocale }) {
  const l = landingCopy[locale];
  const href = (path: string) => localePath(locale, path);

  return (
    <header className={styles.hero} aria-labelledby="hero-title">
      <div className={`${shared.wrap} ${styles.grid}`}>
        <div className={styles.copy}>
          <h1 id="hero-title" className={styles.title}>
            {HERO[locale].title.map((line, i) => <span key={line} className={styles.line}><span style={{ animationDelay: `${i * 140}ms` }}>{line}{i === HERO[locale].title.length - 1 && <b>!</b>}</span></span>)}
          </h1>
          <p className={styles.sub}>{HERO[locale].lead}</p>
          <form action={href("/offers")} className={styles.search}>
            <input name="q" placeholder={HERO[locale].place} aria-label={HERO[locale].place} />
            <button>{HERO[locale].cta}</button>
          </form>
          <div className={styles.cities}>{CITIES.map(([city, arabic]) => <a key={city} href={`${href("/offers")}?city=${encodeURIComponent(city)}`}>{locale === "ar" ? arabic : city}</a>)}</div>
          <ul className={styles.proof}>{PROOF[locale].map((item) => <li key={item}><i aria-hidden="true">✓</i>{item}</li>)}</ul>
          <div className={styles.under}><a href={`${href("/offers/map")}?locate=1`}>{HERO[locale].locate}</a><a href={href("/for-shops")}>{HERO[locale].shop}</a></div>
        </div>

        <div className={styles.stage} role="img" aria-label={l.hero.stageLabel}>
          <div className={styles.disc} aria-hidden="true" />
          <div className={styles.peeks} aria-hidden="true">
            {PEEKS.map((peek, i) => (
              <div key={peek.src} className={styles.peek} style={{ "--x": peek.x, "--y": peek.y, "--rot": `${peek.rot}deg`, "--d": i } as CSSProperties}>
                <div className={styles.peekCard}>
                  <Image src={peek.src} alt="" width={600} height={360} sizes="(max-width: 860px) 26vw, 190px" />
                  <span>{l.hero.peeks[i]}</span>
                </div>
              </div>
            ))}
          </div>
          
          <div className={styles.bagWrap}>
            <BrandBag variant="intro" priority alt="" sizes="(max-width: 860px) 70vw, 460px" sunColor="rgb(253 190 46 / .3)">
              <div className={styles.tag}><del>60 DH</del><strong>30 DH</strong>{HERO[locale].example}</div>
            </BrandBag>
          </div>
        </div>
      </div>
    </header>
  );
}
