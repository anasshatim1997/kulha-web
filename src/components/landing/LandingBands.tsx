import Image from "next/image";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { headings } from "@/lib/i18n/landing-headings";
import { localePath } from "@/lib/navigation";
import { TrackedLink } from "@/components/landing/TrackedLink";
import s from "./landing-bands.module.css";

const TILES = [["BREAD_PASTRY", "/landing/art-bakery.webp"], ["PREPARED_MEALS", "/landing/art-meals.webp"], ["DRINKS", "/landing/orange.svg"], ["FRUIT_VEG", "/landing/art-produce.webp"], ["GROCERIES", "/landing/art-grocery.webp"], ["SURPRISE_BASKET", "/brand/kulha-bag.png"]] as const;

const COPY = {
  en: { tiles: ["Bread & pastry", "Cooked meals", "Drinks", "Fruit & veg", "Groceries", "Surprise basket"], lead: "Every basket you pick up is food that gets eaten, money back in your pocket and a sale for a local shop.", pledges: [["Pay at the shop", "Nothing is charged online."], ["Changed your mind?", "Cancel free before the pickup window starts."], ["Allergens, told straight", "Declared by the shop. If unknown, we say unknown."], ["Shops checked first", "Our team reviews a shop before it can publish."]], find: "Find baskets near me", register: "Register my shop" },
  fr: { tiles: ["Pain & viennoiseries", "Plats cuisinés", "Boissons", "Fruits & légumes", "Épicerie", "Panier surprise"], lead: "Chaque panier récupéré, c’est de la nourriture mangée, des économies pour vous et une vente pour un commerce local.", pledges: [["Payez sur place", "Rien n’est débité en ligne."], ["Un empêchement ?", "Annulation gratuite avant le début du créneau."], ["Allergènes, en toute clarté", "Déclarés par le commerce. S’ils sont inconnus, nous le disons."], ["Commerces vérifiés", "Notre équipe examine chaque commerce avant publication."]], find: "Trouver un panier", register: "Inscrire mon commerce" },
  ar: { tiles: ["الخبز والمعجنات", "وجبات مطبوخة", "مشروبات", "فواكه وخضر", "بقالة", "سلة مفاجأة"], lead: "كل سلة تستلمها هي طعام يؤكل، ومال توفره، وبيع لمتجر محلي.", pledges: [["الدفع في المتجر", "لا يتم خصم أي مبلغ عبر الإنترنت."], ["غيّرت رأيك؟", "ألغِ مجاناً قبل بدء وقت الاستلام."], ["مسببات الحساسية بوضوح", "يصرّح بها المتجر، وإن كانت مجهولة نقول ذلك."], ["متاجر مُراجَعة", "يراجع فريقنا كل متجر قبل أن ينشر."]], find: "ابحث عن سلة قريبة", register: "سجّل متجري" },
} as const;

export function Categories({ locale }: { locale: SiteLocale }) {
  return (
    <section className={s.cats}><div className={s.wrap}>
      <h2>{headings[locale].categories}</h2>
      <div className={s.bento}>{TILES.map(([category, src], i) => (
        <TrackedLink key={category} href={`${localePath(locale, "/offers")}?category=${category}`} className={s.tile} event="landing_category_click" params={{ placement: "category_tiles", label: category, locale }}>
          <strong>{COPY[locale].tiles[i]}</strong>
          <Image src={src} alt="" width={600} height={360} sizes="(max-width: 700px) 46vw, 380px" />
        </TrackedLink>
      ))}</div>
    </div></section>
  );
}

export function Pledge({ locale }: { locale: SiteLocale }) {
  return (
    <section className={s.pledge}><div className={s.wrap}>
      <h2>{headings[locale].benefits}</h2>
      <p>{COPY[locale].lead}</p>
      <ul>{COPY[locale].pledges.map(([title, body]) => <li key={title}><h3>{title}</h3><p>{body}</p></li>)}</ul>
    </div></section>
  );
}

export function Closer({ locale }: { locale: SiteLocale }) {
  const [lead, mark] = [headings[locale].final.replace(/\s?!$/, ""), "!"];
  const place = { en: ["A basket, a shop, a product…", "Show baskets"], fr: ["Un panier, un commerce, un produit…", "Voir les paniers"], ar: ["سلة، متجر أو منتج…", "عرض السلال"] }[locale];
  return (
    <section className={s.end}>
      {["bakery", "meals", "produce", "grocery"].map((art) => <Image key={art} src={`/landing/art-${art}.webp`} alt="" width={600} height={360} sizes="260px" style={{ borderRadius: 22 }} />)}
      <h2>{lead}<b>{mark}</b></h2>
      <form action={localePath(locale, "/offers")} className={s.find}>
        <input name="q" placeholder={place[0]} aria-label={place[0]} />
        <button>{place[1]}</button>
      </form>
      <TrackedLink href={localePath(locale, "/merchant/apply")} event="landing_shop_cta_click" params={{ placement: "final_secondary", locale }}>{COPY[locale].register}</TrackedLink>
    </section>
  );
}
