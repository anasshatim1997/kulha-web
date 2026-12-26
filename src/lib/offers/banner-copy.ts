import type { SiteLocale } from "@/lib/i18n/site-copy";

export type BannerCopy = {
  label: string;
  tabHours: string; tabNear: string; tabWish: string;
  hoursTitle: string; hoursTitleTomorrow: string; hoursSub: string; hoursSubTomorrow: string; hoursPeak: string; now: string; basketsAt: string;
  nearTitle: string; nearSub: string; walk: string; km: string;
  wishTitle: string; wishSub: string; endingNow: string; left: string; seeAll: string;
  emptyTitle: string; emptySub: string; hello: string; helloNamed: string;
  partialNote: string; view: string;
};

const fr: BannerCopy = {
  label: "Trouver un panier", tabHours: "Par heure", tabNear: "Près de moi", tabWish: "Par envie",
  hoursTitle: "Quand passer le chercher ?", hoursTitleTomorrow: "Demain matin, c'est possible aussi", hoursSub: "Paniers disponibles par heure de retrait aujourd'hui", hoursSubTomorrow: "Paniers disponibles par heure de retrait demain",
  hoursPeak: "Le plus de choix", now: "Maintenant", basketsAt: "paniers à",
  nearTitle: "Le plus proche de vous", nearSub: "Selon votre position", walk: "à pied", km: "km",
  wishTitle: "Qu'avez-vous envie de manger ?", wishSub: "Choisissez une catégorie", endingNow: "Bientôt terminé", left: "restant", seeAll: "Tout voir",
  emptyTitle: "Aucun panier disponible pour le moment", emptySub: "De nouveaux paniers sont publiés chaque jour. Repassez plus tard.",
  hello: "Bonjour", helloNamed: "Bonjour {name}", partialNote: "Aperçu des paniers les plus proches", view: "Voir",
};
const en: BannerCopy = {
  label: "Find a basket", tabHours: "By hour", tabNear: "Near me", tabWish: "By craving",
  hoursTitle: "When can you pick up?", hoursTitleTomorrow: "Tomorrow morning works too", hoursSub: "Available baskets by pickup hour today", hoursSubTomorrow: "Available baskets by pickup hour tomorrow",
  hoursPeak: "Most choice", now: "Now", basketsAt: "baskets at",
  nearTitle: "Closest to you", nearSub: "Based on your location", walk: "on foot", km: "km",
  wishTitle: "What are you craving?", wishSub: "Pick a category", endingNow: "Ending soon", left: "left", seeAll: "See all",
  emptyTitle: "No baskets available right now", emptySub: "New baskets are published every day. Check back later.",
  hello: "Hello", helloNamed: "Hello {name}", partialNote: "Preview of the closest baskets", view: "View",
};
const ar: BannerCopy = {
  label: "ابحث عن سلة", tabHours: "حسب الساعة", tabNear: "بالقرب مني", tabWish: "حسب الرغبة",
  hoursTitle: "متى يمكنك الاستلام؟", hoursTitleTomorrow: "غدا صباحا أيضا", hoursSub: "السلال المتاحة حسب ساعة الاستلام اليوم", hoursSubTomorrow: "السلال المتاحة حسب ساعة الاستلام غدا",
  hoursPeak: "أكبر اختيار", now: "الآن", basketsAt: "سلال عند",
  nearTitle: "الأقرب إليك", nearSub: "حسب موقعك", walk: "مشيا", km: "كم",
  wishTitle: "ماذا تشتهي اليوم؟", wishSub: "اختر فئة", endingNow: "تنتهي قريبا", left: "متبقي", seeAll: "عرض الكل",
  emptyTitle: "لا توجد سلال متاحة حاليا", emptySub: "تُنشر سلال جديدة كل يوم. عد لاحقا.",
  hello: "مرحبا", helloNamed: "مرحبا {name}", partialNote: "معاينة لأقرب السلال", view: "عرض",
};

export function bannerCopy(locale: SiteLocale): BannerCopy {
  return locale === "ar" ? ar : locale === "en" ? en : fr;
}
