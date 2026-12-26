import type { SiteLocale } from "@/lib/i18n/site-copy";

export type TopSlotStep = { title: string; caption: string };

export type TopSlotCopy = {
  // First-basket intro
  introLabel: string;
  titleA: string;
  /** {pct} */
  titleB: string;
  /** {amount} */
  titleBSaving: string;
  titleBPlain: string;
  /** {pct} */
  chipPct: string;
  cheapBaskets: (formatted: string, count: number) => string;
  availableBaskets: (formatted: string, count: number) => string;
  steps: [TopSlotStep, TopSlotStep, TopSlotStep];
  cta: string;
  howItWorks: string;
  dismiss: string;
  // Pickup strip
  stripLabel: string;
  stripUpcoming: string;
  stripOpen: string;
  stripClosing: string;
  directions: string;
  newTab: string;
  code: string;
  hideCode: string;
  codeTitle: string;
  codeHint: string;
  details: string;
  moreOne: string;
  /** {n} */
  moreMany: string;
  // Header badge
  headerUpcoming: (count: number) => string;
};

const fr: TopSlotCopy = {
  introLabel: "Comment sauver un panier",
  titleA: "Sauve un panier en 3 étapes",
  titleB: "Jusqu’à {pct} sur des paniers sauvés du gaspillage",
  titleBSaving: "Économise jusqu’à {amount} sur ton panier",
  titleBPlain: "Des paniers à petit prix, sauvés du gaspillage",
  chipPct: "jusqu’à {pct}",
  cheapBaskets: (n, count) => `${n} ${count === 1 ? "panier" : "paniers"} à petit prix`,
  availableBaskets: (n, count) => `${n} ${count === 1 ? "panier disponible" : "paniers disponibles"}, à récupérer dans leur créneau`,
  steps: [
    { title: "Réserve", caption: "Choisis un panier" },
    { title: "Récupère", caption: "Passe au commerce dans ton créneau" },
    { title: "Savoure", caption: "Un bon repas, zéro gaspillage" },
  ],
  cta: "Voir les paniers",
  howItWorks: "Comment ça marche ?",
  dismiss: "Fermer",
  stripLabel: "Ton retrait",
  stripUpcoming: "Ton retrait ouvre dans",
  stripOpen: "À récupérer maintenant, il te reste",
  stripClosing: "Dernière chance, ça ferme dans",
  directions: "Itinéraire",
  newTab: "(s’ouvre dans un nouvel onglet)",
  code: "Mon code",
  hideCode: "Masquer le code",
  codeTitle: "Ton code de retrait",
  codeHint: "Montre-le au commerce.",
  details: "Voir ma réservation",
  moreOne: "+1 autre réservation",
  moreMany: "+{n} autres réservations",
  headerUpcoming: (count) => `${count} à venir`,
};

const en: TopSlotCopy = {
  introLabel: "How to rescue a basket",
  titleA: "Rescue a basket in 3 steps",
  titleB: "Up to {pct} off baskets saved from waste",
  titleBSaving: "Save up to {amount} on your basket",
  titleBPlain: "Low-price baskets, saved from waste",
  chipPct: "up to {pct}",
  cheapBaskets: (n, count) => `${n} ${count === 1 ? "basket" : "baskets"} at a low price`,
  availableBaskets: (n, count) => `${n} ${count === 1 ? "basket" : "baskets"} available, to collect in their time slot`,
  steps: [
    { title: "Reserve", caption: "Pick a basket" },
    { title: "Collect", caption: "Visit the shop in your time slot" },
    { title: "Enjoy", caption: "A good meal, zero waste" },
  ],
  cta: "See baskets",
  howItWorks: "How it works",
  dismiss: "Dismiss",
  stripLabel: "Your pickup",
  stripUpcoming: "Your pickup opens in",
  stripOpen: "Ready to collect, time left",
  stripClosing: "Last chance, closes in",
  directions: "Directions",
  newTab: "(opens in a new tab)",
  code: "My code",
  hideCode: "Hide code",
  codeTitle: "Your pickup code",
  codeHint: "Show it at the shop.",
  details: "View my reservation",
  moreOne: "+1 more reservation",
  moreMany: "+{n} more reservations",
  headerUpcoming: (count) => `${count} upcoming`,
};

const ar: TopSlotCopy = {
  introLabel: "كيف تنقذ سلة",
  titleA: "أنقذ سلة في 3 خطوات",
  titleB: "حتى {pct} على سلال أُنقذت من الهدر",
  titleBSaving: "وفّر حتى {amount} على سلتك",
  titleBPlain: "سلال بأسعار صغيرة، أُنقذت من الهدر",
  chipPct: "حتى {pct}",
  cheapBaskets: (n, count) => `${n} ${count === 1 ? "سلة" : "سلال"} بأسعار صغيرة`,
  availableBaskets: (n, count) => `${n} ${count === 1 ? "سلة متاحة" : "سلال متاحة"}، للاستلام في وقتها المحدد`,
  steps: [
    { title: "احجز", caption: "اختر سلة" },
    { title: "استلم", caption: "مرّ على المتجر في الوقت المحدد" },
    { title: "استمتع", caption: "وجبة طيبة بلا هدر" },
  ],
  cta: "عرض السلال",
  howItWorks: "كيف تعمل؟",
  dismiss: "إغلاق",
  stripLabel: "استلامك",
  stripUpcoming: "يفتح استلامك خلال",
  stripOpen: "جاهزة للاستلام، الوقت المتبقي",
  stripClosing: "فرصتك الأخيرة، يُغلق خلال",
  directions: "الاتجاهات",
  newTab: "(يفتح في تبويب جديد)",
  code: "رمزي",
  hideCode: "إخفاء الرمز",
  codeTitle: "رمز الاستلام",
  codeHint: "أظهر هذا الرمز للمتجر.",
  details: "عرض حجزي",
  moreOne: "+1 حجز آخر",
  moreMany: "+{n} حجوزات أخرى",
  headerUpcoming: (count) => `${count} قادمة`,
};

export function topSlotCopy(locale: SiteLocale): TopSlotCopy {
  return locale === "ar" ? ar : locale === "en" ? en : fr;
}
