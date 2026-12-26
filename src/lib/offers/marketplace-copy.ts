import type { SiteLocale } from "@/lib/i18n/site-copy";

type MarketplaceCopy = {
  greetingMorning: string;
  greetingEvening: string;
  tonightNamed: string;
  tonight: string;
  tomorrowNamed: string;
  tomorrow: string;
  noneNamed: string;
  none: string;
  location: string;
  availableNow: string;
  availabilityUnavailable: string;
  endingSoon: string;
  allBaskets: string;
  search: string;
  searchPlaceholder: string;
  searchAction: string;
  pickupNow: string;
  pickupTonight: string;
  pickupTomorrow: string;
  category: string;
  nearMe: string;
  list: string;
  map: string;
  sort: string;
  resultCount: string;
  distance: string;
  distanceUnavailable: string;
  walkingUnavailable: string;
  pickupWindow: string;
  price: string;
  declaredValue: string;
  savings: string;
  savingsUnavailable: string;
  originalUnavailable: string;
  reserve: string;
  details: string;
  stockLeft: string;
  soldOut: string;
  photoUnavailable: string;
  pickupEndsIn: string;
  emptyTitle: string;
  emptyBody: string;
  errorTitle: string;
  errorBody: string;
  retry: string;
  reservationTitle: string;
  reservationTimeLeft: string;
  reservationAddress: string;
  reservationCta: string;
  reservationUnavailable: string;
  filterSubmit: string;
  allCategories: string;
};

const copy: Record<SiteLocale, MarketplaceCopy> = {
  fr: {
    greetingMorning: "Bonjour",
    greetingEvening: "Bonsoir",
    tonightNamed: "{greeting} {name}, {count} paniers à récupérer ce soir.",
    tonight: "{greeting}, {count} paniers à récupérer ce soir.",
    tomorrowNamed: "{greeting} {name}, rien à récupérer ce soir. {count} paniers sont prévus demain matin.",
    tomorrow: "{greeting}, rien à récupérer ce soir. {count} paniers sont prévus demain matin.",
    noneNamed: "{greeting} {name}, aucun panier annoncé pour ce soir ou demain matin.",
    none: "{greeting}, aucun panier annoncé pour ce soir ou demain matin.",
    location: "Près de moi",
    availableNow: "disponibles maintenant",
    availabilityUnavailable: "Disponibilités momentanément indisponibles.",
    endingSoon: "Se termine bientôt",
    allBaskets: "Tous les paniers",
    search: "Rechercher",
    searchPlaceholder: "Un panier, un commerce, un produit…",
    searchAction: "Rechercher",
    pickupNow: "Maintenant",
    pickupTonight: "Ce soir",
    pickupTomorrow: "Demain",
    category: "Catégorie",
    nearMe: "Près de moi",
    list: "Liste",
    map: "Carte",
    sort: "Trier par",
    resultCount: "paniers disponibles",
    distance: "Distance",
    distanceUnavailable: "Distance indisponible",
    walkingUnavailable: "Temps à pied non communiqué",
    pickupWindow: "Retrait",
    price: "Prix du panier",
    declaredValue: "Valeur déclarée",
    savings: "Tu économises",
    savingsUnavailable: "Économie non renseignée",
    originalUnavailable: "Prix de référence non communiqué",
    reserve: "Réserver",
    details: "Détails",
    stockLeft: "Il en reste {count}",
    soldOut: "Épuisé",
    photoUnavailable: "Photo non fournie par le commerce",
    pickupEndsIn: "Fin du retrait dans",
    emptyTitle: "Aucun panier à afficher pour le moment",
    emptyBody: "Les paniers apparaissent ici dès qu’un commerce publie ses disponibilités. Essaie un autre créneau ou enlève quelques filtres.",
    errorTitle: "Les paniers ne sont pas accessibles",
    errorBody: "Le service n’a pas répondu. Réessaie sans perdre tes filtres.",
    retry: "Réessayer",
    reservationTitle: "Ta réservation à récupérer",
    reservationTimeLeft: "Temps restant",
    reservationAddress: "Adresse de retrait",
    reservationCta: "Voir ma réservation",
    reservationUnavailable: "Les informations de réservation ne sont pas disponibles.",
    filterSubmit: "Appliquer",
    allCategories: "Toutes les catégories",
  },
  en: {
    greetingMorning: "Good morning",
    greetingEvening: "Good evening",
    tonightNamed: "{greeting} {name}, {count} baskets to collect tonight.",
    tonight: "{greeting}, {count} baskets to collect tonight.",
    tomorrowNamed: "{greeting} {name}, none to collect tonight. {count} baskets are listed for tomorrow morning.",
    tomorrow: "{greeting}, none to collect tonight. {count} baskets are listed for tomorrow morning.",
    noneNamed: "{greeting} {name}, no baskets are listed for tonight or tomorrow morning.",
    none: "{greeting}, no baskets are listed for tonight or tomorrow morning.",
    location: "Near me",
    availableNow: "available now",
    availabilityUnavailable: "Live availability is temporarily unavailable.",
    endingSoon: "Ending soon",
    allBaskets: "All baskets",
    search: "Search",
    searchPlaceholder: "A basket, shop or product…",
    searchAction: "Search",
    pickupNow: "Now",
    pickupTonight: "Tonight",
    pickupTomorrow: "Tomorrow",
    category: "Category",
    nearMe: "Near me",
    list: "List",
    map: "Map",
    sort: "Sort by",
    resultCount: "available baskets",
    distance: "Distance",
    distanceUnavailable: "Distance unavailable",
    walkingUnavailable: "Walking time not provided",
    pickupWindow: "Pickup",
    price: "Basket price",
    declaredValue: "Declared value",
    savings: "You save",
    savingsUnavailable: "Savings not provided",
    originalUnavailable: "Reference price not provided",
    reserve: "Reserve",
    details: "Details",
    stockLeft: "{count} left",
    soldOut: "Sold out",
    photoUnavailable: "No photo provided by the shop",
    pickupEndsIn: "Pickup ends in",
    emptyTitle: "No baskets to show right now",
    emptyBody: "Baskets appear here when a shop publishes availability. Try another pickup window or remove a filter.",
    errorTitle: "Baskets are unavailable",
    errorBody: "The service did not respond. Try again without losing your filters.",
    retry: "Try again",
    reservationTitle: "Your basket is ready to collect",
    reservationTimeLeft: "Time left",
    reservationAddress: "Pickup address",
    reservationCta: "View my reservation",
    reservationUnavailable: "Reservation details are unavailable.",
    filterSubmit: "Apply",
    allCategories: "All categories",
  },
  ar: {
    greetingMorning: "صباح الخير",
    greetingEvening: "مساء الخير",
    tonightNamed: "{greeting} {name}، هناك {count} سلة لاستلامها هذا المساء.",
    tonight: "{greeting}، هناك {count} سلة لاستلامها هذا المساء.",
    tomorrowNamed: "{greeting} {name}، لا توجد سلال هذا المساء. هناك {count} سلة صباح الغد.",
    tomorrow: "{greeting}، لا توجد سلال هذا المساء. هناك {count} سلة صباح الغد.",
    noneNamed: "{greeting} {name}، لا توجد سلال معلنة لهذا المساء أو صباح الغد.",
    none: "{greeting}، لا توجد سلال معلنة لهذا المساء أو صباح الغد.",
    location: "بالقرب مني",
    availableNow: "متاحة الآن",
    availabilityUnavailable: "التوفر المباشر غير متاح مؤقتاً.",
    endingSoon: "ينتهي قريباً",
    allBaskets: "كل السلال",
    search: "بحث",
    searchPlaceholder: "سلة أو متجر أو منتج…",
    searchAction: "ابحث",
    pickupNow: "الآن",
    pickupTonight: "هذا المساء",
    pickupTomorrow: "غداً",
    category: "الفئة",
    nearMe: "بالقرب مني",
    list: "القائمة",
    map: "الخريطة",
    sort: "ترتيب حسب",
    resultCount: "سلة متاحة",
    distance: "المسافة",
    distanceUnavailable: "المسافة غير متاحة",
    walkingUnavailable: "مدة المشي غير متاحة",
    pickupWindow: "الاستلام",
    price: "سعر السلة",
    declaredValue: "القيمة المعلنة",
    savings: "وفّرت",
    savingsUnavailable: "التوفير غير مذكور",
    originalUnavailable: "السعر المرجعي غير مذكور",
    reserve: "احجز",
    details: "التفاصيل",
    stockLeft: "متبقي {count}",
    soldOut: "نفدت الكمية",
    photoUnavailable: "لم يضف المتجر صورة",
    pickupEndsIn: "ينتهي الاستلام خلال",
    emptyTitle: "لا توجد سلال للعرض حالياً",
    emptyBody: "ستظهر السلال هنا عندما تعلن المتاجر عن توفرها. جرّب وقت استلام آخر أو أزل بعض عوامل التصفية.",
    errorTitle: "السلال غير متاحة",
    errorBody: "لم تستجب الخدمة. حاول مجدداً مع الاحتفاظ بعوامل التصفية.",
    retry: "إعادة المحاولة",
    reservationTitle: "سلتك جاهزة للاستلام",
    reservationTimeLeft: "الوقت المتبقي",
    reservationAddress: "عنوان الاستلام",
    reservationCta: "عرض حجزي",
    reservationUnavailable: "تفاصيل الحجز غير متاحة.",
    filterSubmit: "تطبيق",
    allCategories: "كل الفئات",
  },
};

export function marketplaceCopy(locale: SiteLocale): MarketplaceCopy {
  return copy[locale];
}
