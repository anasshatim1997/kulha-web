import type { SiteLocale } from "@/lib/i18n/site-copy";

export type HelpTopic = "delay" | "documents" | "details" | "other";

/** Everything the "question about your application" panel says, in the three site languages. */
export type HelpCopy = {
    trigger: string;
    title: string;
    lead: string;
    close: string;
    recapSent: (date: string) => string;
    faqTitle: string;
    faq: { q: string; a: string }[];
    contactTitle: string;
    topicLabel: string;
    topics: Record<HelpTopic, string>;
    messageLabel: string;
    messagePlaceholder: string;
    messageHint: string;
    sendEmail: string;
    sendWhatsApp: string;
    noChannel: string;
    editInfo: string;
    replyTime: string;
    mailSubject: (shop: string, topic: string) => string;
    mailBody: (message: string, shop: string, sent: string) => string;
};

const fr: HelpCopy = {
    trigger: "Obtenir de l’aide",
    title: "Une question sur votre dossier ?",
    lead: "La réponse se trouve peut-être ci-dessous. Sinon, écrivez à l’équipe KULHA! : nous répondons sous 48 h ouvrables.",
    close: "Fermer",
    recapSent: (date) => `Dossier envoyé le ${date}`,
    faqTitle: "Réponses rapides",
    faq: [
        { q: "Combien de temps dure l’examen ?", a: "L’équipe KULHA! répond sous 48 h ouvrables. Vous êtes prévenu par e-mail dès que le statut change : inutile de relancer." },
        { q: "Quels documents peuvent m’être demandés ?", a: "Une pièce d’identité (CNIE) lisible et, parfois, un justificatif de votre activité. Si une pièce est nécessaire, elle apparaît sur cette page avec les consignes de l’équipe." },
        { q: "Puis-je modifier les informations de mon commerce ?", a: "Oui, tant que le dossier est en cours d’examen : utilisez « Modifier » dans la carte « Votre commerce » et enregistrez vos changements." },
        { q: "Que se passe-t-il après l’approbation ?", a: "Vous accédez à votre espace commerçant, vous publiez vos offres, et elles deviennent visibles par les clients dès leur mise en ligne." },
    ],
    contactTitle: "Écrire à l’équipe",
    topicLabel: "Sujet",
    topics: { delay: "Délai d’examen", documents: "Mes documents", details: "Mes informations", other: "Autre question" },
    messageLabel: "Votre message",
    messagePlaceholder: "Décrivez votre question en quelques lignes…",
    messageHint: "Le nom de votre commerce et la date d’envoi du dossier sont ajoutés automatiquement.",
    sendEmail: "Envoyer par e-mail",
    sendWhatsApp: "Écrire sur WhatsApp",
    noChannel: "Le contact direct sera bientôt disponible ici. En attendant, vous serez prévenu par e-mail dès que le statut change.",
    editInfo: "Modifier mes informations",
    replyTime: "Réponse sous 48 h ouvrables",
    mailSubject: (shop, topic) => `Dossier KULHA! · ${shop} · ${topic}`,
    mailBody: (message, shop, sent) => `Bonjour,\n\n${message}\n\n—\nCommerce : ${shop}\nDossier envoyé le : ${sent}`,
};

const en: HelpCopy = {
    trigger: "Get help",
    title: "A question about your application?",
    lead: "The answer may be below. If not, write to the KULHA! team: we reply within 48 working hours.",
    close: "Close",
    recapSent: (date) => `Application sent on ${date}`,
    faqTitle: "Quick answers",
    faq: [
        { q: "How long does the review take?", a: "The KULHA! team replies within 48 working hours. You are told by e-mail as soon as the status changes, so there is no need to follow up." },
        { q: "Which documents might I be asked for?", a: "A readable identity card (CNIE) and, sometimes, proof of your activity. If a document is needed, it appears on this page with the team’s instructions." },
        { q: "Can I change my shop’s details?", a: "Yes, while the application is under review: use “Edit” in the “Your shop” card and save your changes." },
        { q: "What happens once I’m approved?", a: "You get access to your shop space, publish your offers, and they become visible to customers as soon as they go live." },
    ],
    contactTitle: "Write to the team",
    topicLabel: "Topic",
    topics: { delay: "Review time", documents: "My documents", details: "My details", other: "Other question" },
    messageLabel: "Your message",
    messagePlaceholder: "Describe your question in a few lines…",
    messageHint: "Your shop name and the date your application was sent are added automatically.",
    sendEmail: "Send by e-mail",
    sendWhatsApp: "Write on WhatsApp",
    noChannel: "Direct contact will be available here soon. Meanwhile, you will be told by e-mail as soon as the status changes.",
    editInfo: "Edit my details",
    replyTime: "Reply within 48 working hours",
    mailSubject: (shop, topic) => `KULHA! application · ${shop} · ${topic}`,
    mailBody: (message, shop, sent) => `Hello,\n\n${message}\n\n—\nShop: ${shop}\nApplication sent on: ${sent}`,
};

const ar: HelpCopy = {
    trigger: "طلب المساعدة",
    title: "هل لديك سؤال عن ملفك؟",
    lead: "قد تجد الجواب أدناه. وإن لم تجده، راسل فريق KULHA! وسنرد خلال 48 ساعة عمل.",
    close: "إغلاق",
    recapSent: (date) => `أُرسل الملف في ${date}`,
    faqTitle: "إجابات سريعة",
    faq: [
        { q: "كم تستغرق المراجعة؟", a: "يرد فريق KULHA! خلال 48 ساعة عمل. ستصلك رسالة بالبريد الإلكتروني فور تغيّر الحالة، فلا حاجة للمتابعة." },
        { q: "ما الوثائق التي قد تُطلب مني؟", a: "بطاقة هوية واضحة (CNIE) وأحياناً ما يثبت نشاطك. إذا لزمت وثيقة فستظهر في هذه الصفحة مع تعليمات الفريق." },
        { q: "هل يمكنني تعديل معلومات متجري؟", a: "نعم، ما دام الملف قيد المراجعة: استخدم «تعديل» في بطاقة «متجرك» ثم احفظ التغييرات." },
        { q: "ماذا يحدث بعد الموافقة؟", a: "تدخل إلى مساحة متجرك وتنشر عروضك، وتصبح مرئية للزبائن فور نشرها." },
    ],
    contactTitle: "راسل الفريق",
    topicLabel: "الموضوع",
    topics: { delay: "مدة المراجعة", documents: "وثائقي", details: "معلوماتي", other: "سؤال آخر" },
    messageLabel: "رسالتك",
    messagePlaceholder: "اشرح سؤالك في بضعة أسطر…",
    messageHint: "يُضاف اسم متجرك وتاريخ إرسال الملف تلقائياً.",
    sendEmail: "إرسال بالبريد الإلكتروني",
    sendWhatsApp: "مراسلة عبر واتساب",
    noChannel: "سيتوفر التواصل المباشر هنا قريباً. وفي هذه الأثناء ستصلك رسالة بالبريد الإلكتروني فور تغيّر الحالة.",
    editInfo: "تعديل معلوماتي",
    replyTime: "الرد خلال 48 ساعة عمل",
    mailSubject: (shop, topic) => `ملف KULHA! · ${shop} · ${topic}`,
    mailBody: (message, shop, sent) => `مرحباً،\n\n${message}\n\n—\nالمتجر: ${shop}\nتاريخ إرسال الملف: ${sent}`,
};

export const helpCopy: Record<SiteLocale, HelpCopy> = { fr, en, ar };