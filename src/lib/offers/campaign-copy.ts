import type { SiteLocale } from "@/lib/i18n/site-copy";

type CampaignCopy = {
  ariaLabel: string;
  eyebrow: string;
  title: string;
  description: string;
  cta: string;
  footnote: string;
};

const copy: Record<SiteLocale, CampaignCopy> = {
  fr: {
    ariaLabel: "Campagne KULHA : bien manger, moins gaspiller",
    eyebrow: "LE BON GOÛT DU LOCAL",
    title: "Le bon goût de faire du bien.",
    description: "Les commerces de ton quartier ont de belles choses à partager. Découvre les saveurs locales à prix doux et donne une seconde chance aux bons produits.",
    cta: "Découvrir les paniers",
    footnote: "Mange local. Gaspille moins.",
  },
  en: {
    ariaLabel: "KULHA campaign: good food, less waste",
    eyebrow: "GOOD FOOD, CLOSE TO HOME",
    title: "Good food. A better kind of find.",
    description: "Your neighbourhood shops have delicious things to share. Discover local favourites at kinder prices and give good food a second chance.",
    cta: "Explore the baskets",
    footnote: "Shop local. Waste less.",
  },
  ar: {
    ariaLabel: "حملة كولها: طعام طيب وهدر أقل",
    eyebrow: "نكهة محلية قريبة منك",
    title: "طعام طيب... وأثر أجمل.",
    description: "محلات الحي لديها الكثير من النكهات لتشاركها معك. اكتشف منتجات محلية بأسعار ألطف وامنح الطعام الجيد فرصة ثانية.",
    cta: "اكتشف السلال",
    footnote: "ادعم المحلي. قلّل الهدر.",
  },
};

export function campaignCopy(locale: SiteLocale): CampaignCopy {
  return copy[locale] ?? copy.fr;
}
