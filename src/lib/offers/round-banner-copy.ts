import type { SiteLocale } from "@/lib/i18n/site-copy";

/**
 * Words of the "tournée du soir" banner above the marketplace grid.
 * The pickup window ("Retrait entre …") and "Tu économises" come from the existing tile and marketplace copy,
 * so the banner never says the same thing in two different ways.
 */
export type RoundBannerCopy = {
  /** Accessible name of the whole banner. */
  region: string;
  /** `distance` is already formatted ("1,4 km"), or null when the shops' positions are not all known. */
  title: (shops: number, distance: string | null) => string;
  addAll: string;
  /** Some of the baskets are already in the basket: the button says what it will really add. */
  addRemaining: (count: number) => string;
  viewBasket: string;
  dismiss: string;
  /** Screen-reader text of one numbered stop. */
  stop: (position: number, shop: string, price: string) => string;
  /** Read out once every stop is in the basket. */
  done: string;
  /** Name of the control that fans out the basket photos. */
  peek: string;
};

const fr: RoundBannerCopy = {
  region: "Ta tournée du soir",
  title: (n, distance) => (distance ? `Ta tournée du soir : ${n} commerces à ${distance}` : `Ta tournée du soir : ${n} commerces`),
  addAll: "Tout ajouter",
  addRemaining: (n) => (n === 1 ? "Ajouter le dernier" : `Ajouter les ${n} autres`),
  viewBasket: "Voir le panier",
  dismiss: "Masquer la tournée du soir",
  stop: (i, shop, price) => `Étape ${i} : ${shop}, ${price}`,
  done: "Ta tournée est dans le panier.",
  peek: "Voir les paniers de la tournée",
};

const en: RoundBannerCopy = {
  region: "Your evening round",
  title: (n, distance) => (distance ? `Your evening round: ${n} shops, ${distance}` : `Your evening round: ${n} shops`),
  addAll: "Add all",
  addRemaining: (n) => (n === 1 ? "Add the last one" : `Add the other ${n}`),
  viewBasket: "View basket",
  dismiss: "Hide the evening round",
  stop: (i, shop, price) => `Stop ${i}: ${shop}, ${price}`,
  done: "Your round is in the basket.",
  peek: "See the baskets in this round",
};

const ar: RoundBannerCopy = {
  region: "جولتك المسائية",
  // The distance is Latin text ("1.3 km"): isolated, or the right-to-left line would show it as "km 1.3".
  title: (n, distance) => (distance ? `جولتك المسائية: ${n} متاجر على بعد \u2066${distance}\u2069` : `جولتك المسائية: ${n} متاجر`),
  addAll: "أضف الكل",
  addRemaining: (n) => `أضف المتبقي (${n})`,
  viewBasket: "عرض السلة",
  dismiss: "إخفاء الجولة المسائية",
  stop: (i, shop, price) => `المحطة ${i}: ${shop}، ${price}`,
  done: "جولتك في السلة.",
  peek: "عرض سلال الجولة",
};

const copy: Record<SiteLocale, RoundBannerCopy> = { fr, en, ar };

export function roundBannerCopy(locale: SiteLocale): RoundBannerCopy {
  return copy[locale];
}
