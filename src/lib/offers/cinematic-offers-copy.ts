import type { SiteLocale } from "@/lib/i18n/site-copy";

type ChapterCopy = {
  shortLabel: string;
  eyebrow: string;
  title: string;
  body: string;
  visualNote: string;
};

type CinematicOffersCopy = {
  ariaLabel: string;
  chapterCount: (current: number) => string;
  stepNumber: (current: number) => string;
  chapters: readonly [ChapterCopy, ChapterCopy, ChapterCopy, ChapterCopy];
  steps: readonly [string, string, string];
  stepEyebrow: string;
  cta: string;
  footnote: string;
  discount: (percentage: number) => string;
  currentPriceLabel: string;
  originalPriceLabel: string;
  imageCaption: string;
  pause: string;
  play: string;
  reducedMotion: string;
  chapterNavigation: string;
};

const values: Record<SiteLocale, CinematicOffersCopy> = {
  fr: {
    ariaLabel: "L’expérience KULHA en quatre chapitres",
    chapterCount: (current) => `${String(current).padStart(2, "0")} / 04`,
    stepNumber: (current) => String(current).padStart(2, "0"),
    chapters: [
      {
        shortLabel: "Découvrir",
        eyebrow: "01 · DÉCOUVRIR",
        title: "Découvrez quelque chose qui mérite d’être sauvé.",
        body: "Des paniers proposés par les commerces du quartier, selon leurs disponibilités réelles.",
        visualNote: "Le goût des bonnes trouvailles locales.",
      },
      {
        shortLabel: "Économiser",
        eyebrow: "02 · ÉCONOMISER",
        title: "Plus de valeur. Moins de gaspillage.",
        body: "Comparez le prix proposé au prix d’origine lorsqu’il est renseigné par le commerce.",
        visualNote: "Des économies calculées à partir des offres publiées.",
      },
      {
        shortLabel: "Récupérer",
        eyebrow: "03 · RÉSERVER & RÉCUPÉRER",
        title: "Réservez votre offre. Récupérez-la chez le commerçant.",
        body: "Choisissez un panier, vérifiez ses informations et son créneau, puis présentez-vous au commerce pour le retrait.",
        visualNote: "Du choix au retrait, sans détour.",
      },
      {
        shortLabel: "Faire confiance",
        eyebrow: "04 · EN TOUTE CLARTÉ",
        title: "Du bon, en toute confiance.",
        body: "Le prix, la disponibilité, le commerce et le créneau de retrait sont affichés pour vous aider à choisir.",
        visualNote: "Les informations utiles, avant de choisir.",
      },
    ],
    steps: ["Choisissez une offre", "Réservez en ligne", "Récupérez au commerce"],
    stepEyebrow: "UN PARCOURS SIMPLE",
    cta: "Explorer les offres",
    footnote: "Offres et disponibilités issues du catalogue des commerces.",
    discount: (percentage) => `Jusqu’à −${percentage} %`,
    currentPriceLabel: "PRIX KULHA",
    originalPriceLabel: "PRIX D’ORIGINE",
    imageCaption: "Une offre publiée",
    pause: "Mettre les chapitres en pause",
    play: "Reprendre les transitions automatiques",
    reducedMotion: "Transitions automatiques désactivées par votre préférence de mouvement réduit.",
    chapterNavigation: "Navigation entre les chapitres",
  },
  en: {
    ariaLabel: "The KULHA experience in four chapters",
    chapterCount: (current) => `${String(current).padStart(2, "0")} / 04`,
    stepNumber: (current) => String(current).padStart(2, "0"),
    chapters: [
      {
        shortLabel: "Discover",
        eyebrow: "01 · DISCOVER",
        title: "Discover something worth saving.",
        body: "Baskets from neighbourhood shops, shaped by what they genuinely have available.",
        visualNote: "Good finds, close to home.",
      },
      {
        shortLabel: "Save",
        eyebrow: "02 · SAVE",
        title: "More value. Less waste.",
        body: "Compare the offer price with the original price whenever the shop has provided one.",
        visualNote: "Savings calculated from published offers.",
      },
      {
        shortLabel: "Collect",
        eyebrow: "03 · RESERVE & COLLECT",
        title: "Reserve your offer. Collect it from the shop.",
        body: "Choose a basket, check its details and pickup window, then visit the shop to collect it.",
        visualNote: "From choosing to collecting, made clear.",
      },
      {
        shortLabel: "Trust",
        eyebrow: "04 · TRUST",
        title: "Good food. Clear information.",
        body: "Price, availability, shop details and pickup window are shown to help you choose with confidence.",
        visualNote: "The details that matter, before you choose.",
      },
    ],
    steps: ["Choose an offer", "Reserve online", "Collect at the shop"],
    stepEyebrow: "A SIMPLE JOURNEY",
    cta: "Explore offers",
    footnote: "Offers and availability come from participating shops’ listings.",
    discount: (percentage) => `Up to −${percentage}%`,
    currentPriceLabel: "KULHA PRICE",
    originalPriceLabel: "ORIGINAL PRICE",
    imageCaption: "A published offer",
    pause: "Pause the chapters",
    play: "Resume automatic transitions",
    reducedMotion: "Automatic transitions are disabled by your reduced-motion preference.",
    chapterNavigation: "Chapter navigation",
  },
  ar: {
    ariaLabel: "تجربة كولها في أربعة فصول",
    chapterCount: (current) => `${new Intl.NumberFormat("ar-MA", { minimumIntegerDigits: 2, maximumFractionDigits: 0 }).format(current)} / ٠٤`,
    stepNumber: (current) => new Intl.NumberFormat("ar-MA", { minimumIntegerDigits: 2, maximumFractionDigits: 0 }).format(current),
    chapters: [
      {
        shortLabel: "اكتشف",
        eyebrow: "٠١ · اكتشف",
        title: "اكتشف ما يستحق فرصة ثانية.",
        body: "سلال من متاجر الحي، وفق المنتجات المتاحة لديها فعليًا.",
        visualNote: "اكتشافات محلية بطعم جميل.",
      },
      {
        shortLabel: "وفّر",
        eyebrow: "٠٢ · وفّر",
        title: "قيمة أكبر. هدر أقل.",
        body: "قارن السعر المعروض بالسعر الأصلي عندما يقدّمه المتجر.",
        visualNote: "توفير محسوب من العروض المنشورة.",
      },
      {
        shortLabel: "استلم",
        eyebrow: "٠٣ · احجز واستلم",
        title: "احجز عرضك واستلمه من المتجر.",
        body: "اختر سلة، وراجع تفاصيلها وموعد الاستلام، ثم توجّه إلى المتجر لاستلامها.",
        visualNote: "من الاختيار إلى الاستلام، بكل وضوح.",
      },
      {
        shortLabel: "اطمئن",
        eyebrow: "٠٤ · بكل ثقة",
        title: "طعام طيب ومعلومات واضحة.",
        body: "السعر والتوفر وبيانات المتجر وموعد الاستلام ظاهرة لمساعدتك على الاختيار.",
        visualNote: "التفاصيل المهمة قبل اتخاذ القرار.",
      },
    ],
    steps: ["اختر عرضًا", "احجز عبر الإنترنت", "استلم من المتجر"],
    stepEyebrow: "رحلة بسيطة",
    cta: "استكشف العروض",
    footnote: "العروض والتوفر من قائمة المتاجر المشاركة.",
    discount: (percentage) => `خصم يصل إلى ${new Intl.NumberFormat("ar-MA", { maximumFractionDigits: 0 }).format(percentage)}٪`,
    currentPriceLabel: "سعر كولها",
    originalPriceLabel: "السعر الأصلي",
    imageCaption: "عرض منشور",
    pause: "إيقاف الفصول مؤقتًا",
    play: "استئناف الانتقال التلقائي",
    reducedMotion: "تم إيقاف الانتقالات التلقائية وفق إعداد تقليل الحركة.",
    chapterNavigation: "التنقل بين الفصول",
  },
};

export function cinematicOffersCopy(locale: SiteLocale): CinematicOffersCopy {
  return values[locale];
}
