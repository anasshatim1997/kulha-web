import type { SiteLocale } from "@/lib/i18n/site-copy";

export type CartCopy = {
  basket: string;
  basketOpen: string;
  count: string; // {count}
  add: string;
  addToBasket: string;
  inBasket: string;
  added: string;
  reserveOnly: string;
  full: string;
  shared: string; // {from} {to}
  noOverlap: string;
  merchantPrice: string;
  savings: string;
  total: string;
  viewCart: string;
  notReserved: string;
  remove: string;
  empty: string;
  emptyHint: string;
  browse: string;
  continueShopping: string;
  addAnother: string;
  stepBasket: string;
  stepConfirm: string;
  stepQr: string;
  confirmMany: string; // {count}
  confirmOne: string;
  slotTitle: string;
  slotLead: string; // {from} {to}
  slotNone: string;
  now: string;
  checking: string;
  unavailable: string;
  priceChanged: string; // {price}
  working: string;
  done: string;
  failed: string;
  retryFailed: string;
  loginNeeded: string;
  login: string;
  amountConfirmed: string;
  qrInReservations: string;
  onlyAfterConfirm: string;
  partial: string;
  subtitle: string; // {count}
  recap: string;
  oneUnit: string;
  basketLabel: string; // aria for the nav
};

const copy: Record<SiteLocale, CartCopy> = {
  fr: {
    basket: "Mon panier",
    basketOpen: "Ouvrir le panier",
    count: "{count} paniers",
    add: "Ajouter",
    addToBasket: "Ajouter au panier",
    inBasket: "Dans le panier",
    added: "Ajouté",
    reserveOnly: "Réserver seulement ce panier",
    full: "Ton panier est plein (5 paniers maximum).",
    shared: "Tu peux tout récupérer entre {from} et {to}",
    noOverlap: "Les créneaux ne se chevauchent pas : tu devras passer à plusieurs moments.",
    merchantPrice: "Prix chez les commerçants",
    savings: "Tu économises",
    total: "Total",
    viewCart: "Voir mon panier et réserver",
    notReserved: "Rien n'est réservé tant que tu n'as pas confirmé.",
    remove: "Retirer",
    empty: "Ton panier est vide",
    emptyHint: "Ajoute des paniers, puis réserve-les en une seule fois.",
    browse: "Découvrir les paniers",
    continueShopping: "Continuer à choisir",
    addAnother: "Ajouter un autre panier",
    stepBasket: "Panier",
    stepConfirm: "Confirmation",
    stepQr: "Retrait avec QR code",
    confirmMany: "Confirmer les {count} réservations",
    confirmOne: "Confirmer la réservation",
    slotTitle: "Ton créneau de retrait",
    slotLead: "Tu peux tout récupérer entre {from} et {to}.",
    slotNone: "Les créneaux ne se chevauchent pas. Vérifie chaque horaire avant de confirmer.",
    now: "Maintenant",
    checking: "Vérification des disponibilités…",
    unavailable: "Ce panier n'est plus disponible.",
    priceChanged: "Le prix a changé : {price}.",
    working: "Réservation en cours…",
    done: "Réservé",
    failed: "Échec de la réservation",
    retryFailed: "Réessayer les paniers en échec",
    loginNeeded: "Connecte-toi avec un compte client pour réserver.",
    login: "Se connecter",
    amountConfirmed: "Le montant est confirmé avant validation.",
    qrInReservations: "Ton QR code apparaît dans « Mes réservations ».",
    onlyAfterConfirm: "Un panier n'est à toi qu'une fois confirmé.",
    partial: "Certains paniers n'ont pas pu être réservés. Ils restent dans ton panier.",
    subtitle: "{count} à récupérer",
    recap: "Récapitulatif",
    oneUnit: "1 panier par offre",
    basketLabel: "Panier",
  },
  en: {
    basket: "My basket",
    basketOpen: "Open the basket",
    count: "{count} baskets",
    add: "Add",
    addToBasket: "Add to basket",
    inBasket: "In your basket",
    added: "Added",
    reserveOnly: "Reserve only this basket",
    full: "Your basket is full (5 baskets maximum).",
    shared: "You can collect everything between {from} and {to}",
    noOverlap: "The pickup windows do not overlap: you will need to go at different times.",
    merchantPrice: "Price at the shops",
    savings: "You save",
    total: "Total",
    viewCart: "View my basket and reserve",
    notReserved: "Nothing is reserved until you confirm.",
    remove: "Remove",
    empty: "Your basket is empty",
    emptyHint: "Add baskets, then reserve them all at once.",
    browse: "Browse baskets",
    continueShopping: "Keep browsing",
    addAnother: "Add another basket",
    stepBasket: "Basket",
    stepConfirm: "Confirmation",
    stepQr: "Pickup with QR code",
    confirmMany: "Confirm the {count} reservations",
    confirmOne: "Confirm the reservation",
    slotTitle: "Your pickup window",
    slotLead: "You can collect everything between {from} and {to}.",
    slotNone: "The pickup windows do not overlap. Check each time before confirming.",
    now: "Now",
    checking: "Checking availability…",
    unavailable: "This basket is no longer available.",
    priceChanged: "The price changed: {price}.",
    working: "Reserving…",
    done: "Reserved",
    failed: "Reservation failed",
    retryFailed: "Retry the failed baskets",
    loginNeeded: "Sign in with a customer account to reserve.",
    login: "Sign in",
    amountConfirmed: "The amount is confirmed before you validate.",
    qrInReservations: "Your QR code appears in “My reservations”.",
    onlyAfterConfirm: "A basket is only yours once confirmed.",
    partial: "Some baskets could not be reserved. They stay in your basket.",
    subtitle: "{count} to collect",
    recap: "Summary",
    oneUnit: "1 basket per offer",
    basketLabel: "Basket",
  },
  ar: {
    basket: "سلتي",
    basketOpen: "فتح السلة",
    count: "{count} سلال",
    add: "أضف",
    addToBasket: "أضف إلى السلة",
    inBasket: "في السلة",
    added: "أُضيف",
    reserveOnly: "احجز هذه السلة فقط",
    full: "سلتك ممتلئة (5 سلال كحد أقصى).",
    shared: "يمكنك استلام كل شيء بين {from} و{to}",
    noOverlap: "مواعيد الاستلام لا تتقاطع، ستحتاج إلى المرور في أوقات مختلفة.",
    merchantPrice: "السعر عند المتاجر",
    savings: "توفّر",
    total: "المجموع",
    viewCart: "عرض السلة والحجز",
    notReserved: "لا يتم حجز أي شيء قبل أن تؤكد.",
    remove: "إزالة",
    empty: "سلتك فارغة",
    emptyHint: "أضف سلالًا ثم احجزها دفعة واحدة.",
    browse: "اكتشف السلال",
    continueShopping: "متابعة الاختيار",
    addAnother: "أضف سلة أخرى",
    stepBasket: "السلة",
    stepConfirm: "التأكيد",
    stepQr: "الاستلام برمز QR",
    confirmMany: "تأكيد {count} حجوزات",
    confirmOne: "تأكيد الحجز",
    slotTitle: "موعد الاستلام",
    slotLead: "يمكنك استلام كل شيء بين {from} و{to}.",
    slotNone: "مواعيد الاستلام لا تتقاطع. تحقق من كل موعد قبل التأكيد.",
    now: "الآن",
    checking: "جارٍ التحقق من التوفر…",
    unavailable: "هذه السلة لم تعد متاحة.",
    priceChanged: "تغيّر السعر: {price}.",
    working: "جارٍ الحجز…",
    done: "تم الحجز",
    failed: "فشل الحجز",
    retryFailed: "إعادة محاولة السلال الفاشلة",
    loginNeeded: "سجّل الدخول بحساب زبون للحجز.",
    login: "تسجيل الدخول",
    amountConfirmed: "يتم تأكيد المبلغ قبل المصادقة.",
    qrInReservations: "يظهر رمز QR الخاص بك في «حجوزاتي».",
    onlyAfterConfirm: "لا تصبح السلة لك إلا بعد التأكيد.",
    partial: "تعذر حجز بعض السلال. تبقى في سلتك.",
    subtitle: "{count} للاستلام",
    recap: "الملخص",
    oneUnit: "سلة واحدة لكل عرض",
    basketLabel: "السلة",
  },
};

export function cartCopy(locale: SiteLocale): CartCopy {
  return copy[locale];
}
