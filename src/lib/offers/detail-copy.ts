import type { SiteLocale } from "@/lib/i18n/site-copy";

export type DetailCopy = {
  howTitle: string;
  steps: [{ title: string; text: string }, { title: string; text: string }, { title: string; text: (window: string) => string }];
  knowTitle: string;
  content: string;
  pickup: string;
  mapTitle: string;
  mapCta: string;
  mapPickup: string;
  mapAria: (shop: string) => string;
  fact: { pickup: string; left: string; area: string };
  baskets: (count: number) => string;
  saving: (amount: string) => string;
  until: (time: string) => string;
  addAria: string;
  reserveOnly: string;
  note: string;
  moreKicker: string;
  moreTitle: string;
  shareAria: string;
  mapSq: string;
  crumbJoin: string;
  walk: (distance: string, minutes: number) => string;
};

const fr: DetailCopy = {
  howTitle: "Comment ça marche",
  steps: [
    { title: "Tu réserves", text: "Tu vérifies le total, puis tu confirmes. Le panier est à toi." },
    { title: "Tu montres ton code", text: "Ton QR code est dans « Mes réservations ». Le commerçant le scanne." },
    { title: "Tu récupères", text: (window) => `Passe au commerce pendant le créneau : ${window}.` },
  ],
  knowTitle: "À savoir",
  content: "Contenu",
  pickup: "Retrait",
  mapTitle: "Où récupérer",
  mapCta: "Ouvrir l’itinéraire",
  mapPickup: "Point de retrait",
  mapAria: (shop) => `Carte du point de retrait de ${shop}`,
  fact: { pickup: "Retrait", left: "Il en reste", area: "Quartier" },
  baskets: (count) => `${count} ${count === 1 ? "panier" : "paniers"}`,
  saving: (amount) => `Tu économises ${amount}`,
  until: (time) => `Retrait jusqu’à ${time}`,
  addAria: "Ajouter au panier",
  reserveOnly: "Réserver seulement ce panier",
  note: "Rien n’est réservé avant ta confirmation.",
  moreKicker: "Aussi à récupérer",
  moreTitle: "D’autres paniers du moment",
  shareAria: "Partager sur WhatsApp",
  mapSq: "Aller à la carte du point de retrait",
  crumbJoin: " · ",
  walk: (distance, minutes) => `${distance} · ${minutes} min à pied`,
};

const en: DetailCopy = {
  howTitle: "How it works",
  steps: [
    { title: "You reserve", text: "Check the total, then confirm. The basket is yours." },
    { title: "You show your code", text: "Your QR code is in “My reservations”. The shop scans it." },
    { title: "You collect", text: (window) => `Visit the shop during the time slot: ${window}.` },
  ],
  knowTitle: "Good to know",
  content: "Contents",
  pickup: "Pickup",
  mapTitle: "Where to collect",
  mapCta: "Get directions",
  mapPickup: "Pickup location",
  mapAria: (shop) => `Map showing the pickup location for ${shop}`,
  fact: { pickup: "Pickup", left: "Left", area: "Area" },
  baskets: (count) => `${count} ${count === 1 ? "basket" : "baskets"}`,
  saving: (amount) => `You save ${amount}`,
  until: (time) => `Pickup until ${time}`,
  addAria: "Add to basket",
  reserveOnly: "Reserve only this basket",
  note: "Nothing is reserved until you confirm.",
  moreKicker: "Also to collect",
  moreTitle: "More baskets right now",
  shareAria: "Share on WhatsApp",
  mapSq: "Jump to the pickup map",
  crumbJoin: " · ",
  walk: (distance, minutes) => `${distance} · ${minutes} min walk`,
};

const ar: DetailCopy = {
  howTitle: "كيف تعمل",
  steps: [
    { title: "تحجز", text: "تراجع المبلغ ثم تؤكد. السلة صارت لك." },
    { title: "تُظهر رمزك", text: "رمز QR الخاص بك في «حجوزاتي». يمسحه التاجر." },
    { title: "تستلم", text: (window) => `مرّ على المتجر خلال الوقت المحدد: ${window}.` },
  ],
  knowTitle: "للعلم",
  content: "المحتوى",
  pickup: "الاستلام",
  mapTitle: "أين تستلم",
  mapCta: "افتح الاتجاهات",
  mapPickup: "موقع الاستلام",
  mapAria: (shop) => `خريطة موقع الاستلام لدى ${shop}`,
  fact: { pickup: "الاستلام", left: "المتبقي", area: "الحي" },
  baskets: (count) => `${count} ${count === 1 ? "سلة" : "سلال"}`,
  saving: (amount) => `توفّر ${amount}`,
  until: (time) => `الاستلام حتى ${time}`,
  addAria: "أضف إلى السلة",
  reserveOnly: "احجز هذه السلة فقط",
  note: "لا يُحجز شيء قبل تأكيدك.",
  moreKicker: "للاستلام أيضاً",
  moreTitle: "سلال أخرى الآن",
  shareAria: "شارك عبر واتساب",
  mapSq: "انتقل إلى خريطة موقع الاستلام",
  crumbJoin: " · ",
  walk: (distance, minutes) => `${distance} · ${minutes} د مشياً`,
};

export function detailCopy(locale: SiteLocale): DetailCopy {
  return locale === "ar" ? ar : locale === "en" ? en : fr;
}
