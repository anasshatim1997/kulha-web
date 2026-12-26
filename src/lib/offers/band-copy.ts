import type { SiteLocale } from "@/lib/i18n/site-copy";
import type { BandCategory } from "@/lib/offers/band-data";

export type BandPart = "day" | "evening";

export type BandCopy = {
  region: string;
  heroDescription: string;
  hoursLabel: string;
  nearTitle: string;
  greeting: (part: BandPart, name: string | null) => string;
  /** The big number comes first so it can be highlighted. */
  headline: (part: BandPart) => string;
  hourHint: (peakHour: number | null) => string;
  hourAria: (hour: number, count: number, isNow: boolean, isPeak: boolean) => string;
  hourGroup: string;
  endsIn: string;
  endingKicker: string;
  endingTitle: string;
  endingHint: string;
  allKicker: string;
  tabs: { hour: string; near: string; craving: string };
  tabAria: { hour: string; near: string; craving: string };
  nearKicker: string;
  nearKickerShort: string;
  walk: (distance: string, minutes: number) => string;
  walkShort: (distance: string, minutes: number) => string;
  left: (count: number) => string;
  addToBasket: string;
  inBasket: string;
  locateTitle: string;
  locateBody: string;
  locateAction: string;
  locating: string;
  locateError: string;
  nearEmpty: string;
  cravingKicker: (count: number, part: BandPart) => string;
  cravingTitle: [string, string, string];
  cravingTitleShort: [string, string, string];
  categories: Record<BandCategory, string>;
  categoryAria: (label: string, count: number) => string;
  tickerLive: string;
  tickerAria: string;
  ticketLabel: string;
  ticketLabelShort: string;
  ticketOpensIn: string;
  ticketLeft: string;
  ticketClosesIn: string;
  ticketDay: { today: string; tomorrow: string };
  ticketCta: string;
  ticketAria: (merchant: string, time: string, status: string) => string;
  headerUpcoming: (count: number) => string;
};

const fr: BandCopy = {
  region: "À la une aujourd’hui",
  heroDescription: "De bons produits, des paniers à prix doux. Trouve ton prochain coup de cœur.",
  hoursLabel: "Retraits disponibles",
  nearTitle: "Un bon plan près de toi",
  greeting: (part, name) => `${part === "evening" ? "Bonsoir" : "Bonjour"}${name ? ` ${name}` : ""}`,
  headline: (part) => (part === "evening" ? "paniers ce soir" : "paniers aujourd’hui"),
  hourHint: (peak) => (peak === null ? "Touche une heure." : `Le plus de choix à ${peak}h. Touche une heure.`),
  hourAria: (hour, count, isNow, isPeak) => `${hour} heures, ${count} ${count === 1 ? "panier" : "paniers"}${isNow ? ", maintenant" : ""}${isPeak ? ", le plus de choix" : ""}`,
  hourGroup: "Nombre de paniers par heure de retrait",
  endsIn: "Se termine dans",
  endingKicker: "Dernières minutes",
  endingTitle: "Se termine bientôt",
  endingHint: "Les retraits les plus proches d’abord",
  allKicker: "Tout le choix",
  tabs: { hour: "Par heure", near: "Près de moi", craving: "Par envie" },
  tabAria: { hour: "Voir les paniers par heure", near: "Voir le panier le plus près de toi", craving: "Voir les paniers par envie" },
  nearKicker: "Le plus près de toi",
  nearKickerShort: "Le plus près",
  walk: (distance, minutes) => `${distance} · ${minutes} min à pied`,
  walkShort: (distance, minutes) => `${distance} · ${minutes} min`,
  left: (count) => (count === 1 ? "Il en reste 1" : `Il en reste ${count}`),
  addToBasket: "Ajouter au panier",
  inBasket: "Dans le panier",
  locateTitle: "Et près de toi ?",
  locateBody: "Active ta position pour voir le panier le plus proche.",
  locateAction: "Me localiser",
  locating: "Recherche…",
  locateError: "Position indisponible. Réessaie.",
  nearEmpty: "Aucun panier à proximité pour l’instant.",
  cravingKicker: (count, part) => `${count} ${count === 1 ? "panier" : "paniers"} ${part === "evening" ? "ce soir" : "aujourd’hui"}`,
  cravingTitle: ["Tu as envie ", "de quoi", " ce soir ?"],
  cravingTitleShort: ["Envie ", "de quoi", " ?"],
  categories: { BREAD_PASTRY: "Boulangerie", PREPARED_MEALS: "Plats", GROCERIES: "Épicerie", FRUIT_VEG: "Fruits", DRINKS: "Boissons", SURPRISE_BASKET: "Surprise" },
  categoryAria: (label, count) => `${label}, ${count} ${count === 1 ? "panier" : "paniers"}`,
  tickerLive: "BIENTÔT",
  tickerAria: "Retraits qui se terminent bientôt",
  ticketLabel: "Ta réservation à récupérer",
  ticketLabelShort: "Ta réservation",
  ticketOpensIn: "ouvre dans",
  ticketLeft: "reste",
  ticketClosesIn: "ferme dans",
  ticketDay: { today: "Aujourd’hui", tomorrow: "Demain" },
  ticketCta: "Voir ma réservation",
  ticketAria: (merchant, time, status) => `Ta réservation à récupérer, ${merchant}, ${time}, ${status}`,
  headerUpcoming: (count) => `${count} à venir`,
};

const en: BandCopy = {
  region: "Featured today",
  heroDescription: "Good food, better prices. Find your next basket and give surplus a second life.",
  hoursLabel: "Pickup times",
  nearTitle: "A good find near you",
  greeting: (part, name) => `${part === "evening" ? "Good evening" : "Hello"}${name ? ` ${name}` : ""}`,
  headline: (part) => (part === "evening" ? "baskets tonight" : "baskets today"),
  hourHint: (peak) => (peak === null ? "Tap an hour." : `Most choice at ${peak}:00. Tap an hour.`),
  hourAria: (hour, count, isNow, isPeak) => `${hour}:00, ${count} ${count === 1 ? "basket" : "baskets"}${isNow ? ", now" : ""}${isPeak ? ", most choice" : ""}`,
  hourGroup: "Baskets by pickup hour",
  endsIn: "Ends in",
  endingKicker: "Last minute",
  endingTitle: "Ending soon",
  endingHint: "Closest pickups first",
  allKicker: "Everything on offer",
  tabs: { hour: "By hour", near: "Near me", craving: "By craving" },
  tabAria: { hour: "See baskets by hour", near: "See the basket closest to you", craving: "See baskets by craving" },
  nearKicker: "Closest to you",
  nearKickerShort: "Closest",
  walk: (distance, minutes) => `${distance} · ${minutes} min walk`,
  walkShort: (distance, minutes) => `${distance} · ${minutes} min`,
  left: (count) => `${count} left`,
  addToBasket: "Add to basket",
  inBasket: "In your basket",
  locateTitle: "What about near you?",
  locateBody: "Turn on your location to see the closest basket.",
  locateAction: "Find me",
  locating: "Looking…",
  locateError: "Location unavailable. Try again.",
  nearEmpty: "No baskets nearby right now.",
  cravingKicker: (count, part) => `${count} ${count === 1 ? "basket" : "baskets"} ${part === "evening" ? "tonight" : "today"}`,
  cravingTitle: ["What do you ", "feel like", " tonight?"],
  cravingTitleShort: ["Craving ", "what", "?"],
  categories: { BREAD_PASTRY: "Bakery", PREPARED_MEALS: "Meals", GROCERIES: "Groceries", FRUIT_VEG: "Fruit", DRINKS: "Drinks", SURPRISE_BASKET: "Surprise" },
  categoryAria: (label, count) => `${label}, ${count} ${count === 1 ? "basket" : "baskets"}`,
  tickerLive: "SOON",
  tickerAria: "Pickups ending soon",
  ticketLabel: "Your reservation to collect",
  ticketLabelShort: "Your reservation",
  ticketOpensIn: "opens in",
  ticketLeft: "left",
  ticketClosesIn: "closes in",
  ticketDay: { today: "Today", tomorrow: "Tomorrow" },
  ticketCta: "View my reservation",
  ticketAria: (merchant, time, status) => `Your reservation to collect, ${merchant}, ${time}, ${status}`,
  headerUpcoming: (count) => `${count} upcoming`,
};

const ar: BandCopy = {
  region: "الأبرز اليوم",
  heroDescription: "منتجات طيبة وأسعار أفضل. اختر سلتك القادمة وامنح فائض الطعام فرصة ثانية.",
  hoursLabel: "مواعيد الاستلام",
  nearTitle: "عرض قريب منك",
  greeting: (part, name) => `${part === "evening" ? "مساء الخير" : "مرحباً"}${name ? ` ${name}` : ""}`,
  headline: (part) => (part === "evening" ? "سلال هذا المساء" : "سلال اليوم"),
  hourHint: (peak) => (peak === null ? "اختر ساعة." : `أكبر اختيار عند ${peak}:00. اختر ساعة.`),
  hourAria: (hour, count, isNow, isPeak) => `الساعة ${hour}، ${count} ${count === 1 ? "سلة" : "سلال"}${isNow ? "، الآن" : ""}${isPeak ? "، أكبر اختيار" : ""}`,
  hourGroup: "عدد السلال حسب ساعة الاستلام",
  endsIn: "ينتهي خلال",
  endingKicker: "الدقائق الأخيرة",
  endingTitle: "تنتهي قريباً",
  endingHint: "الأقرب موعداً أولاً",
  allKicker: "كل الخيارات",
  tabs: { hour: "بالساعة", near: "قربي", craving: "بالرغبة" },
  tabAria: { hour: "عرض السلال حسب الساعة", near: "عرض أقرب سلة إليك", craving: "عرض السلال حسب الرغبة" },
  nearKicker: "الأقرب إليك",
  nearKickerShort: "الأقرب",
  walk: (distance, minutes) => `${distance} · ${minutes} د مشياً`,
  walkShort: (distance, minutes) => `${distance} · ${minutes} د`,
  left: (count) => `بقي ${count}`,
  addToBasket: "أضف إلى السلة",
  inBasket: "في سلتك",
  locateTitle: "وماذا عن قربك؟",
  locateBody: "فعّل موقعك لترى أقرب سلة.",
  locateAction: "حدّد موقعي",
  locating: "جارٍ البحث…",
  locateError: "الموقع غير متاح. حاول مجدداً.",
  nearEmpty: "لا توجد سلال قريبة الآن.",
  cravingKicker: (count, part) => `${count} ${count === 1 ? "سلة" : "سلال"} ${part === "evening" ? "هذا المساء" : "اليوم"}`,
  cravingTitle: ["ماذا ", "تشتهي", " هذا المساء؟"],
  cravingTitleShort: ["ماذا ", "تشتهي", "؟"],
  categories: { BREAD_PASTRY: "مخبزة", PREPARED_MEALS: "وجبات", GROCERIES: "بقالة", FRUIT_VEG: "فواكه", DRINKS: "مشروبات", SURPRISE_BASKET: "مفاجأة" },
  categoryAria: (label, count) => `${label}، ${count} ${count === 1 ? "سلة" : "سلال"}`,
  tickerLive: "قريباً",
  tickerAria: "عمليات استلام تنتهي قريباً",
  ticketLabel: "حجزك للاستلام",
  ticketLabelShort: "حجزك",
  ticketOpensIn: "يفتح خلال",
  ticketLeft: "متبقٍ",
  ticketClosesIn: "يُغلق خلال",
  ticketDay: { today: "اليوم", tomorrow: "غداً" },
  ticketCta: "عرض حجزي",
  ticketAria: (merchant, time, status) => `حجزك للاستلام، ${merchant}، ${time}، ${status}`,
  headerUpcoming: (count) => `${count} قادمة`,
};

export function bandCopy(locale: SiteLocale): BandCopy {
  return locale === "ar" ? ar : locale === "en" ? en : fr;
}
