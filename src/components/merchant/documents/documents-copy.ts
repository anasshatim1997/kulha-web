import type { SiteLocale } from "@/lib/i18n/site-copy";
import type { DocType } from "./model";

/** Everything the application-tracking screen says, in the three site languages. */
export type DocumentsCopy = {
    eyebrow: string;
    reviewTitle: string;
    reviewLead: string;
    reviewPill: string;
    actionTitle: string;
    actionLead: (n: number) => string;
    actionPill: (n: number) => string;
    infoPill: string;
    trackingTitle: string;
    steps: { sent: string; review: string; reviewState: string; decision: string; decisionState: string; publish: string; publishState: string };
    stepDone: string;
    stepCurrent: string;
    statResponse: string;
    statResponseValue: string;
    statRequested: string;
    statUpdated: string;
    noneTitle: string;
    noneBody: string;
    sentTitle: string;
    sentBody: string;
    receivedTitle: string;
    receivedBody: string;
    infoBoxTitle: string;
    question: string;
    whatsapp: string;
    requestsTitle: string;
    receivedCount: (received: number, total: number) => string;
    toSend: string;
    redoBadge: string;
    receivedBadge: string;
    verifiedBadge: string;
    recto: string;
    verso: string;
    add: string;
    change: string;
    remove: string;
    chooseFile: string;
    formats: string;
    sideFormats: string;
    singleFile: string;
    separateSides: string;
    dropHere: string;
    hint: Record<DocType, string>;
    fullTitle: Record<DocType, string>;
    missingName: Record<DocType, string>;
    sideWord: { recto: string; verso: string };
    missing: (list: string) => string;
    ready: string;
    sendTeam: string;
    sending: (done: number, total: number) => string;
    dueBy: (date: string) => string;
    dueSoon: string;
    overdue: string;
    messageTitle: string;
    teamName: string;
    messageFallback: (list: string) => string;
    replyIn: string;
    shopTitle: string;
    edit: string;
    editInfo: string;
    address: string;
    phone: string;
    hours: string;
    loading: string;
    loadError: string;
    retry: string;
    errorTooLarge: string;
    errorType: string;
    errorImageType: string;
    errorUpload: string;
    sentLive: string;
    mb: string;
    kb: string;
    backAccount: string;
    suspendedNote: string;
};

/** "N documents" in Arabic follows the language's plural classes. */
function arCount(n: number): string {
    const form = new Intl.PluralRules("ar").select(n);
    if (form === "one") return "وثيقة واحدة";
    if (form === "two") return "وثيقتين";
    if (form === "few") return `${n} وثائق`;
    return `${n} وثيقة`;
}

const fr: DocumentsCopy = {
    eyebrow: "ESPACE PROFESSIONNEL",
    reviewTitle: "Dossier en cours d’examen",
    reviewLead: "Aucune action n’est requise de votre part pour le moment.",
    reviewPill: "En cours d’examen",
    actionTitle: "Documents à transmettre",
    actionLead: (n) => `L’équipe KULHA! a demandé ${n} ${n > 1 ? "pièces" : "pièce"} pour poursuivre l’examen de votre dossier.`,
    actionPill: (n) => `Action requise · ${n} ${n > 1 ? "documents" : "document"}`,
    infoPill: "Action requise",
    trackingTitle: "Suivi de votre dossier",
    steps: { sent: "Dossier envoyé", review: "Examen par l’équipe", reviewState: "En cours", decision: "Décision", decisionState: "Par e-mail", publish: "Publication", publishState: "Vos offres en ligne" },
    stepDone: "terminé",
    stepCurrent: "en cours",
    statResponse: "Délai de réponse",
    statResponseValue: "48 h ouvrables",
    statRequested: "Documents demandés",
    statUpdated: "Dernière mise à jour",
    noneTitle: "Aucun document demandé",
    noneBody: "Lorsqu’une pièce sera nécessaire, elle apparaîtra ici avec les consignes de l’équipe.",
    sentTitle: "Merci, vos pièces sont envoyées",
    sentBody: "L’équipe KULHA! les vérifie et vous prévient par e-mail dès que le statut change.",
    receivedTitle: "Vos pièces sont transmises",
    receivedBody: "L’équipe KULHA! les vérifie. Vous serez prévenu par e-mail dès que le statut change.",
    infoBoxTitle: "Votre dossier doit être complété",
    question: "Une question sur votre dossier ?",
    whatsapp: "WhatsApp",
    requestsTitle: "Pièces demandées",
    receivedCount: (received, total) => `${received} sur ${total} ${total > 1 ? "pièces reçues" : "pièce reçue"}`,
    toSend: "À transmettre",
    redoBadge: "Nouvel envoi demandé",
    receivedBadge: "Reçu · en vérification",
    verifiedBadge: "Validé",
    recto: "Recto",
    verso: "Verso",
    add: "Ajouter",
    change: "Changer",
    remove: "Retirer",
    chooseFile: "Choisir un fichier",
    formats: "JPG, PNG ou PDF · 10 Mo maximum",
    sideFormats: "JPG ou PNG",
    singleFile: "J’ai un seul fichier recto-verso",
    separateSides: "Envoyer le recto et le verso séparément",
    dropHere: "Déposez le fichier ici",
    hint: {
        CNIE: "Recto et verso, lisibles, en cours de validité.",
        RC: "Page avec le nom et le numéro de votre commerce.",
        ICE: "Document où figure le numéro ICE, bien lisible.",
        PATENT: "Nom de l’entreprise, activité et adresse lisibles.",
        OTHER: "Copie complète, lisible et à jour.",
    },
    fullTitle: {
        CNIE: "Carte nationale d’identité (CNIE)",
        RC: "Registre de commerce (RC)",
        ICE: "Identifiant commun (ICE)",
        PATENT: "Taxe professionnelle (patente)",
        OTHER: "Pièce complémentaire",
    },
    missingName: { CNIE: "CNIE", RC: "registre de commerce", ICE: "ICE", PATENT: "patente", OTHER: "pièce complémentaire" },
    sideWord: { recto: "recto", verso: "verso" },
    missing: (list) => `Il manque : ${list}`,
    ready: "Tout est prêt à être envoyé.",
    sendTeam: "Envoyer à l’équipe",
    sending: (done, total) => `Envoi ${done} sur ${total}…`,
    dueBy: (date) => `À envoyer avant le ${date}`,
    dueSoon: "bientôt",
    overdue: "délai dépassé",
    messageTitle: "Message de l’équipe",
    teamName: "Équipe KULHA!",
    messageFallback: (list) => `Bonjour, pour finaliser la vérification, merci de nous envoyer : ${list}.`,
    replyIn: "Réponse sous 24 h après votre envoi",
    shopTitle: "Votre commerce",
    edit: "Modifier",
    editInfo: "Modifier mes informations",
    address: "Adresse",
    phone: "Téléphone",
    hours: "Horaires",
    loading: "Chargement de votre dossier…",
    loadError: "Impossible de charger vos documents.",
    retry: "Réessayer",
    errorTooLarge: "Ce fichier dépasse 10 Mo. Choisissez-en un plus léger.",
    errorType: "Format non pris en charge. Choisissez un fichier JPG, PNG ou PDF.",
    errorImageType: "Pour le recto et le verso, choisissez une photo JPG ou PNG.",
    errorUpload: "L’envoi a échoué. Vérifiez votre connexion puis réessayez.",
    sentLive: "Vos pièces ont été envoyées à l’équipe.",
    mb: "Mo",
    kb: "Ko",
    backAccount: "Retour à mon compte",
    suspendedNote: "Contactez l’équipe KULHA! pour obtenir des précisions.",
};

const en: DocumentsCopy = {
    eyebrow: "BUSINESS SPACE",
    reviewTitle: "Application under review",
    reviewLead: "Nothing is needed from you right now.",
    reviewPill: "Under review",
    actionTitle: "Documents to send",
    actionLead: (n) => `The KULHA! team asked for ${n} ${n > 1 ? "documents" : "document"} to continue reviewing your application.`,
    actionPill: (n) => `Action needed · ${n} ${n > 1 ? "documents" : "document"}`,
    infoPill: "Action needed",
    trackingTitle: "Application progress",
    steps: { sent: "Application sent", review: "Team review", reviewState: "In progress", decision: "Decision", decisionState: "By email", publish: "Publication", publishState: "Your offers online" },
    stepDone: "done",
    stepCurrent: "in progress",
    statResponse: "Response time",
    statResponseValue: "48 working hours",
    statRequested: "Documents requested",
    statUpdated: "Last update",
    noneTitle: "No documents requested",
    noneBody: "When a document is needed, it will appear here with the team's instructions.",
    sentTitle: "Thank you, your documents are sent",
    sentBody: "The KULHA! team is checking them and will email you as soon as the status changes.",
    receivedTitle: "Your documents are in",
    receivedBody: "The KULHA! team is checking them. We will email you as soon as the status changes.",
    infoBoxTitle: "Your application needs to be completed",
    question: "A question about your application?",
    whatsapp: "WhatsApp",
    requestsTitle: "Requested documents",
    receivedCount: (received, total) => `${received} of ${total} ${total > 1 ? "documents" : "document"} received`,
    toSend: "To send",
    redoBadge: "New copy requested",
    receivedBadge: "Received · under review",
    verifiedBadge: "Verified",
    recto: "Front",
    verso: "Back",
    add: "Add",
    change: "Change",
    remove: "Remove",
    chooseFile: "Choose a file",
    formats: "JPG, PNG or PDF · 10 MB maximum",
    sideFormats: "JPG or PNG",
    singleFile: "I have one file with both sides",
    separateSides: "Send front and back separately",
    dropHere: "Drop the file here",
    hint: {
        CNIE: "Both sides, readable, still valid.",
        RC: "The page with your business name and number.",
        ICE: "A document showing your ICE number, clearly readable.",
        PATENT: "Business name, activity and address readable.",
        OTHER: "A complete, readable and up-to-date copy.",
    },
    fullTitle: {
        CNIE: "National identity card (CNIE)",
        RC: "Commercial register (RC)",
        ICE: "Company identifier (ICE)",
        PATENT: "Professional tax (patente)",
        OTHER: "Additional document",
    },
    missingName: { CNIE: "identity card", RC: "commercial register", ICE: "ICE", PATENT: "patente", OTHER: "additional document" },
    sideWord: { recto: "front", verso: "back" },
    missing: (list) => `Missing: ${list}`,
    ready: "Everything is ready to send.",
    sendTeam: "Send to the team",
    sending: (done, total) => `Sending ${done} of ${total}…`,
    dueBy: (date) => `Send before ${date}`,
    dueSoon: "soon",
    overdue: "past due",
    messageTitle: "Message from the team",
    teamName: "KULHA! team",
    messageFallback: (list) => `Hello, to finish the review, please send us: ${list}.`,
    replyIn: "Reply within 24 h of your upload",
    shopTitle: "Your business",
    edit: "Edit",
    editInfo: "Edit my details",
    address: "Address",
    phone: "Phone",
    hours: "Hours",
    loading: "Loading your application…",
    loadError: "We could not load your documents.",
    retry: "Try again",
    errorTooLarge: "This file is over 10 MB. Please choose a smaller one.",
    errorType: "Unsupported format. Choose a JPG, PNG or PDF file.",
    errorImageType: "For the front and back, choose a JPG or PNG photo.",
    errorUpload: "The upload failed. Check your connection and try again.",
    sentLive: "Your documents were sent to the team.",
    mb: "MB",
    kb: "KB",
    backAccount: "Back to my account",
    suspendedNote: "Contact the KULHA! team for details.",
};

const ar: DocumentsCopy = {
    eyebrow: "المساحة المهنية",
    reviewTitle: "الطلب قيد المراجعة",
    reviewLead: "لا يلزمك أي إجراء في الوقت الحالي.",
    reviewPill: "قيد المراجعة",
    actionTitle: "الوثائق المطلوب إرسالها",
    actionLead: (n) => `طلب فريق KULHA! ${arCount(n)} لمواصلة مراجعة ملفك.`,
    actionPill: (n) => `مطلوب إجراء · ${arCount(n)}`,
    infoPill: "مطلوب إجراء",
    trackingTitle: "تتبّع ملفك",
    steps: { sent: "تم إرسال الملف", review: "مراجعة الفريق", reviewState: "جارية", decision: "القرار", decisionState: "عبر البريد", publish: "النشر", publishState: "عروضك على الإنترنت" },
    stepDone: "مكتمل",
    stepCurrent: "جارٍ",
    statResponse: "مدة الرد",
    statResponseValue: "48 ساعة عمل",
    statRequested: "الوثائق المطلوبة",
    statUpdated: "آخر تحديث",
    noneTitle: "لا توجد وثائق مطلوبة",
    noneBody: "عند الحاجة إلى وثيقة، ستظهر هنا مع تعليمات الفريق.",
    sentTitle: "شكراً، تم إرسال وثائقك",
    sentBody: "يتحقق فريق KULHA! منها وسيراسلك عبر البريد فور تغيّر الحالة.",
    receivedTitle: "تم استلام وثائقك",
    receivedBody: "يتحقق فريق KULHA! منها وسنراسلك عبر البريد فور تغيّر الحالة.",
    infoBoxTitle: "ملفك يحتاج إلى استكمال",
    question: "هل لديك سؤال عن ملفك؟",
    whatsapp: "واتساب",
    requestsTitle: "الوثائق المطلوبة",
    receivedCount: (received, total) => `تم استلام ${received} من ${total}`,
    toSend: "للإرسال",
    redoBadge: "مطلوب إرسال جديد",
    receivedBadge: "تم الاستلام · قيد التحقق",
    verifiedBadge: "تم التحقق",
    recto: "الوجه",
    verso: "الظهر",
    add: "إضافة",
    change: "تغيير",
    remove: "إزالة",
    chooseFile: "اختيار ملف",
    formats: "JPG أو PNG أو PDF · 10 ميغابايت كحد أقصى",
    sideFormats: "JPG أو PNG",
    singleFile: "لدي ملف واحد يضم الوجهين",
    separateSides: "إرسال الوجه والظهر منفصلين",
    dropHere: "أفلت الملف هنا",
    hint: {
        CNIE: "الوجهان، مقروءان، وسارية المفعول.",
        RC: "الصفحة التي يظهر فيها اسم متجرك ورقمه.",
        ICE: "وثيقة يظهر فيها رقم ICE بوضوح.",
        PATENT: "اسم المقاولة والنشاط والعنوان مقروءة.",
        OTHER: "نسخة كاملة ومقروءة وحديثة.",
    },
    fullTitle: {
        CNIE: "البطاقة الوطنية للتعريف (CNIE)",
        RC: "السجل التجاري (RC)",
        ICE: "المعرّف الموحد للمقاولة (ICE)",
        PATENT: "الضريبة المهنية (Patente)",
        OTHER: "وثيقة إضافية",
    },
    missingName: { CNIE: "البطاقة الوطنية", RC: "السجل التجاري", ICE: "ICE", PATENT: "الضريبة المهنية", OTHER: "وثيقة إضافية" },
    sideWord: { recto: "الوجه", verso: "الظهر" },
    missing: (list) => `ينقص: ${list}`,
    ready: "كل شيء جاهز للإرسال.",
    sendTeam: "إرسال إلى الفريق",
    sending: (done, total) => `إرسال ${done} من ${total}…`,
    dueBy: (date) => `للإرسال قبل ${date}`,
    dueSoon: "قريباً",
    overdue: "انتهى الأجل",
    messageTitle: "رسالة من الفريق",
    teamName: "فريق KULHA!",
    messageFallback: (list) => `مرحباً، لإتمام المراجعة نرجو إرسال: ${list}.`,
    replyIn: "الرد خلال 24 ساعة بعد الإرسال",
    shopTitle: "متجرك",
    edit: "تعديل",
    editInfo: "تعديل معلوماتي",
    address: "العنوان",
    phone: "الهاتف",
    hours: "الأوقات",
    loading: "جارٍ تحميل ملفك…",
    loadError: "تعذر تحميل وثائقك.",
    retry: "إعادة المحاولة",
    errorTooLarge: "يتجاوز هذا الملف 10 ميغابايت. اختر ملفاً أصغر.",
    errorType: "صيغة غير مدعومة. اختر ملف JPG أو PNG أو PDF.",
    errorImageType: "للوجه والظهر، اختر صورة JPG أو PNG.",
    errorUpload: "فشل الإرسال. تحقق من اتصالك ثم أعد المحاولة.",
    sentLive: "تم إرسال وثائقك إلى الفريق.",
    mb: "ميغابايت",
    kb: "كيلوبايت",
    backAccount: "العودة إلى حسابي",
    suspendedNote: "تواصل مع فريق KULHA! للحصول على توضيحات.",
};

export const documentsCopy: Record<SiteLocale, DocumentsCopy> = { fr, en, ar };
