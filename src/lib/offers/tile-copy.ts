import type { SiteLocale } from "@/lib/i18n/site-copy";

export type FeatureTileCopy = {
  region: string;
  slideLabel: (index: number, total: number) => string;
  goTo: (index: number) => string;
  previous: string;
  next: string;
  pause: string;
  play: string;
  tour: {
    kicker: string;
    title: (shops: number) => string;
    between: (from: string, to: string) => string;
    until: (to: string) => string;
    addAll: (total: string) => string;
    mapLabel: (shops: number) => string;
  };
  surprise: { kicker: string; title: string; lead: string; cta: string; caption: string };
  hour: {
    kicker: string;
    titleEvening: string;
    titleDay: string;
    lead: string;
    cta: string;
    now: string;
    barLabel: string;
    /** `time` is the deadline, for example "20:00". */
    endingLabel: (count: number, time: string) => string;
  };
  deal: { kicker: string; title: (amount: string) => string; add: (price: string) => string };
  brand: { title: string; lead: string; cta: string };
};

const fr: FeatureTileCopy = {
  region: "À la une",
  slideLabel: (i, n) => `${i} sur ${n}`,
  goTo: (i) => `Aller à la diapositive ${i}`,
  previous: "Diapositive précédente",
  next: "Diapositive suivante",
  pause: "Mettre le défilement en pause",
  play: "Relancer le défilement",
  tour: {
    kicker: "Ta tournée du soir",
    title: (n) => `${n} commerces, une seule balade.`,
    between: (a, b) => `Retrait entre ${a} et ${b}`,
    until: (b) => `Retrait jusqu’à ${b}`,
    addAll: (total) => `Tout ajouter · ${total}`,
    mapLabel: (n) => `Carte schématique : ${n} commerces reliés par une tournée`,
  },
  surprise: {
    kicker: "Ouvre le sac",
    title: "Un panier surprise t’attend.",
    lead: "Tu vois le prix et le créneau de retrait avant d’ouvrir. Le contenu, lui, reste une surprise.",
    cta: "Ouvrir le sac",
    caption: "Panier surprise",
  },
  hour: {
    kicker: "L’heure Kulha",
    titleEvening: "Ce soir, ça part vite.",
    titleDay: "Aujourd’hui, ça part vite.",
    lead: "Chaque panier a une heure de fin. Quand il part, il ne revient pas.",
    cta: "Voir ce qui se termine",
    now: "Il est",
    barLabel: "Progression jusqu’à la fin du créneau",
    endingLabel: (n, time) => `${n === 1 ? "panier se termine" : "paniers se terminent"} avant ${time}`,
  },
  deal: {
    kicker: "Le bon plan du moment",
    title: (amount) => `${amount} économisés sur un seul panier.`,
    add: (price) => `Ajouter · ${price}`,
  },
  brand: {
    title: "La bonne affaire du quartier mérite une seconde chance.",
    lead: "Des paniers à petit prix, sauvés du gaspillage, à récupérer près de chez toi.",
    cta: "Voir les paniers",
  },
};

const en: FeatureTileCopy = {
  region: "Featured",
  slideLabel: (i, n) => `${i} of ${n}`,
  goTo: (i) => `Go to slide ${i}`,
  previous: "Previous slide",
  next: "Next slide",
  pause: "Pause the carousel",
  play: "Resume the carousel",
  tour: {
    kicker: "Your evening round",
    title: (n) => `${n} shops, one walk.`,
    between: (a, b) => `Collect between ${a} and ${b}`,
    until: (b) => `Collect until ${b}`,
    addAll: (total) => `Add all · ${total}`,
    mapLabel: (n) => `Schematic map: ${n} shops linked in one round`,
  },
  surprise: {
    kicker: "Open the bag",
    title: "A surprise basket is waiting.",
    lead: "You see the price and the pickup slot before you open it. What’s inside stays a surprise.",
    cta: "Open the bag",
    caption: "Surprise basket",
  },
  hour: {
    kicker: "The Kulha hour",
    titleEvening: "Tonight, they go fast.",
    titleDay: "Today, they go fast.",
    lead: "Every basket has an end time. Once it’s gone, it doesn’t come back.",
    cta: "See what’s ending",
    now: "It’s",
    barLabel: "Progress until the pickup slot ends",
    endingLabel: (n, time) => `${n === 1 ? "basket ends" : "baskets end"} before ${time}`,
  },
  deal: {
    kicker: "Deal of the moment",
    title: (amount) => `${amount} saved on a single basket.`,
    add: (price) => `Add · ${price}`,
  },
  brand: {
    title: "The neighbourhood’s best deals deserve a second chance.",
    lead: "Low-price baskets saved from waste, ready to collect near you.",
    cta: "See baskets",
  },
};

const ar: FeatureTileCopy = {
  region: "في الواجهة",
  slideLabel: (i, n) => `${i} من ${n}`,
  goTo: (i) => `الانتقال إلى الشريحة ${i}`,
  previous: "الشريحة السابقة",
  next: "الشريحة التالية",
  pause: "إيقاف التمرير مؤقتاً",
  play: "استئناف التمرير",
  tour: {
    kicker: "جولتك المسائية",
    title: (n) => `${n} متاجر، جولة واحدة.`,
    between: (a, b) => `الاستلام بين ${a} و${b}`,
    until: (b) => `الاستلام حتى ${b}`,
    addAll: (total) => `أضف الكل · ${total}`,
    mapLabel: (n) => `خريطة تخطيطية: ${n} متاجر في جولة واحدة`,
  },
  surprise: {
    kicker: "افتح الكيس",
    title: "سلة مفاجأة بانتظارك.",
    lead: "ترى السعر وموعد الاستلام قبل أن تفتحها، أما المحتوى فيبقى مفاجأة.",
    cta: "افتح الكيس",
    caption: "سلة مفاجأة",
  },
  hour: {
    kicker: "ساعة كولها",
    titleEvening: "هذا المساء، تنفد بسرعة.",
    titleDay: "اليوم، تنفد بسرعة.",
    lead: "لكل سلة موعد انتهاء. وإذا حُجزت فلن تعود.",
    cta: "شاهد ما ينتهي قريباً",
    now: "الساعة الآن",
    barLabel: "التقدم حتى نهاية موعد الاستلام",
    endingLabel: (n, time) => `${n === 1 ? "سلة تنتهي" : n >= 11 ? "سلة تنتهي" : "سلال تنتهي"} قبل ${time}`,
  },
  deal: {
    kicker: "أفضل عرض الآن",
    title: (amount) => `وفّر ${amount} على سلة واحدة.`,
    add: (price) => `أضف · ${price}`,
  },
  brand: {
    title: "أفضل عروض الحي تستحق فرصة ثانية.",
    lead: "سلال بأسعار صغيرة أُنقذت من الهدر، تستلمها قرب منزلك.",
    cta: "شاهد السلال",
  },
};

const copy: Record<SiteLocale, FeatureTileCopy> = { fr, en, ar };

export function featureTileCopy(locale: SiteLocale): FeatureTileCopy {
  return copy[locale];
}
