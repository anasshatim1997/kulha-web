import type { SiteLocale } from "@/lib/i18n/site-copy";

/**
 * Copy that belongs only to the redesigned landing page.
 *
 * Everything the page can reuse (hero title and lead, how-it-works steps, trust items, FAQ, final CTA...) still comes from
 * `siteCopy`, so there is one source of truth for approved wording. Only text that did not exist before lives here.
 * No figures, testimonials or merchant names appear in this file on purpose: the page must not show unverified claims.
 */
export type LandingCopy = {
  hero: {
    proof: readonly [string, string, string];
    /** Names of the three baskets peeking out of the bag (illustration only, no prices). */
    peeks: readonly [string, string, string];
    bagAlt: string;
    stageLabel: string;
  };
  scene: {
    label: string;
    captions: readonly [string, string, string];
    cards: readonly [string, string, string, string];
    scrollHint: string;
  };
  categories: { cta: string; tileLabels: readonly [string, string, string, string] };
  offers: {
    kicker: string;
    title: string;
    lead: string;
    viewAll: string;
    emptyCta: string;
    errorTitle: string;
    errorBody: string;
    loadingLabel: string;
  };
  how: {
    kicker: string;
    phoneLabel: string;
    sample: string;
    screens: {
      discoverTitle: string;
      discoverRows: readonly [string, string, string];
      reserveTitle: string;
      reserveRows: readonly [string, string, string];
      reserveButton: string;
      pickupTitle: string;
      pickupHint: string;
    };
  };
  benefits: { kicker: string; impactTitle: string; impactBody: string };
  trust: { kicker: string };
  shops: {
    kicker: string;
    demoLabel: string;
    sample: string;
    fields: readonly [string, string, string];
    published: string;
    reservationToast: string;
  };
  faq: { kicker: string; allQuestions: string };
  finalCta: { kicker: string };
};

export const landingCopy: Record<SiteLocale, LandingCopy> = {
  fr: {
    hero: {
      proof: ["Réservation simple", "Prix réduits", "Retrait en boutique"],
      peeks: ["Boulangerie", "Plats du jour", "Fruits & légumes"],
      bagAlt: "Le sac KULHA!",
      stageLabel: "Le sac KULHA! avec trois paniers qui en sortent",
    },
    scene: {
      label: "Comment un invendu devient un panier",
      captions: ["Ce qui n’a pas été vendu aujourd’hui…", "…devient un panier à prix doux.", "Vous réservez, puis vous passez le récupérer."],
      cards: ["Boulangerie", "Plats du jour", "Fruits & légumes", "Épicerie"],
      scrollHint: "Faites défiler",
    },
    categories: { cta: "Voir les paniers", tileLabels: ["Boulangeries", "Cafés & restaurants", "Fruits & légumes", "Épiceries"] },
    offers: {
      kicker: "Publiés par les commerces",
      title: "Les paniers à saisir en ce moment.",
      lead: "Chaque panier affiche son prix, son créneau de retrait et le commerce qui le prépare.",
      viewAll: "Voir tous les paniers",
      emptyCta: "Suivre le lancement",
      errorTitle: "Les paniers ne se chargent pas.",
      errorBody: "Rien n’est perdu : vous pouvez ouvrir la liste complète des paniers ou réessayer dans un instant.",
      loadingLabel: "Chargement des paniers",
    },
    how: {
      kicker: "Comment ça marche",
      phoneLabel: "Aperçu de l’application KULHA!",
      sample: "Aperçu illustratif",
      screens: {
        discoverTitle: "Près de vous",
        discoverRows: ["Boulangerie", "Café & restaurant", "Fruits & légumes"],
        reserveTitle: "Votre panier",
        reserveRows: ["Contenu annoncé", "Prix en MAD", "Créneau de retrait"],
        reserveButton: "Réserver",
        pickupTitle: "Code de retrait",
        pickupHint: "À présenter au commerce",
      },
    },
    benefits: {
      kicker: "Pourquoi KULHA!",
      impactTitle: "Et l’impact ?",
      impactBody: "Nous ne publions aucun chiffre tant que le pilote n’a pas démarré. Les résultats réels seront affichés ici, avec leur méthode de calcul.",
    },
    trust: { kicker: "Avant de réserver" },
    shops: {
      kicker: "Pour les commerces",
      demoLabel: "Aperçu de l’espace commerçant",
      sample: "Aperçu illustratif",
      fields: ["Contenu", "Prix", "Créneau de retrait"],
      published: "Panier publié",
      reservationToast: "Une réservation arrive",
    },
    faq: { kicker: "Questions fréquentes", allQuestions: "Toutes les questions" },
    finalCta: { kicker: "KULHA! · Maroc" },
  },
  en: {
    hero: {
      proof: ["Easy reservation", "Reduced prices", "Collect in store"],
      peeks: ["Bakery", "Daily dishes", "Fruit & veg"],
      bagAlt: "The KULHA! bag",
      stageLabel: "The KULHA! bag with three baskets coming out of it",
    },
    scene: {
      label: "How unsold food becomes a basket",
      captions: ["What didn’t sell today…", "…becomes a lower-priced basket.", "You reserve it, then pick it up."],
      cards: ["Bakery", "Daily dishes", "Fruit & veg", "Grocery"],
      scrollHint: "Scroll",
    },
    categories: { cta: "See baskets", tileLabels: ["Bakeries", "Cafés & restaurants", "Fruit & veg", "Grocers"] },
    offers: {
      kicker: "Published by shops",
      title: "Baskets you can grab right now.",
      lead: "Every basket shows its price, its collection window and the shop preparing it.",
      viewAll: "See all baskets",
      emptyCta: "Follow the launch",
      errorTitle: "Baskets aren’t loading.",
      errorBody: "Nothing is lost: open the full list of baskets or try again in a moment.",
      loadingLabel: "Loading baskets",
    },
    how: {
      kicker: "How it works",
      phoneLabel: "Preview of the KULHA! app",
      sample: "Illustrative preview",
      screens: {
        discoverTitle: "Near you",
        discoverRows: ["Bakery", "Café & restaurant", "Fruit & veg"],
        reserveTitle: "Your basket",
        reserveRows: ["Declared contents", "Price in MAD", "Collection window"],
        reserveButton: "Reserve",
        pickupTitle: "Pickup code",
        pickupHint: "Show it at the shop",
      },
    },
    benefits: {
      kicker: "Why KULHA!",
      impactTitle: "What about the impact?",
      impactBody: "We publish no figures until the pilot has started. Real results will appear here, with how they are calculated.",
    },
    trust: { kicker: "Before you reserve" },
    shops: {
      kicker: "For shops",
      demoLabel: "Preview of the shop space",
      sample: "Illustrative preview",
      fields: ["Contents", "Price", "Collection window"],
      published: "Basket published",
      reservationToast: "A reservation is coming in",
    },
    faq: { kicker: "Frequently asked questions", allQuestions: "All questions" },
    finalCta: { kicker: "KULHA! · Morocco" },
  },
  ar: {
    hero: {
      proof: ["حجز بسيط", "أسعار مخفضة", "الاستلام من المتجر"],
      peeks: ["مخبزة", "أطباق اليوم", "فواكه وخضروات"],
      bagAlt: "حقيبة KULHA!",
      stageLabel: "حقيبة KULHA! تخرج منها ثلاث سلال",
    },
    scene: {
      label: "كيف تتحول المنتجات غير المباعة إلى سلة",
      captions: ["ما لم يُبع اليوم…", "…يصبح سلة بسعر أقل.", "تحجزها ثم تمرّ لاستلامها."],
      cards: ["مخبزة", "أطباق اليوم", "فواكه وخضروات", "بقالة"],
      scrollHint: "مرّر للأسفل",
    },
    categories: { cta: "شاهد السلال", tileLabels: ["المخابز", "المقاهي والمطاعم", "فواكه وخضروات", "البقالات"] },
    offers: {
      kicker: "منشورة من المتاجر",
      title: "سلال يمكنك حجزها الآن.",
      lead: "تعرض كل سلة سعرها وموعد استلامها والمتجر الذي يجهزها.",
      viewAll: "شاهد كل السلال",
      emptyCta: "تابع الإطلاق",
      errorTitle: "تعذر تحميل السلال.",
      errorBody: "لم يضع شيء: يمكنك فتح قائمة السلال الكاملة أو المحاولة بعد لحظات.",
      loadingLabel: "جارٍ تحميل السلال",
    },
    how: {
      kicker: "كيف تعمل",
      phoneLabel: "معاينة تطبيق KULHA!",
      sample: "معاينة توضيحية",
      screens: {
        discoverTitle: "بالقرب منك",
        discoverRows: ["مخبزة", "مقهى ومطعم", "فواكه وخضروات"],
        reserveTitle: "سلتك",
        reserveRows: ["المحتوى المعلن", "السعر بالدرهم", "موعد الاستلام"],
        reserveButton: "احجز",
        pickupTitle: "رمز الاستلام",
        pickupHint: "اعرضه على المتجر",
      },
    },
    benefits: {
      kicker: "لماذا KULHA!",
      impactTitle: "وماذا عن الأثر؟",
      impactBody: "لا ننشر أي أرقام قبل انطلاق التجربة. ستظهر النتائج الحقيقية هنا مع طريقة احتسابها.",
    },
    trust: { kicker: "قبل الحجز" },
    shops: {
      kicker: "للمتاجر",
      demoLabel: "معاينة مساحة المتجر",
      sample: "معاينة توضيحية",
      fields: ["المحتوى", "السعر", "موعد الاستلام"],
      published: "تم نشر السلة",
      reservationToast: "يصلك حجز جديد",
    },
    faq: { kicker: "الأسئلة الشائعة", allQuestions: "كل الأسئلة" },
    finalCta: { kicker: "KULHA! · المغرب" },
  },
};
