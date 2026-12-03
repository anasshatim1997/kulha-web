"use client";

import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import { AlertCircle, Camera, CheckCircle2, Clock3, FileText, ShieldCheck, UploadCloud } from "lucide-react";
import { api } from "@/lib/api/client";
import { describeError } from "@/lib/api/errors";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import styles from "./MerchantDocumentCenter.module.css";

type Requirement = {
    id: string;
    code: string;
    title: string;
    instructions: string | null;
    required: boolean;
    status: "REQUESTED" | "SUBMITTED" | "ACCEPTED";
    requestMessage: string | null;
    dueAt: string | null;
    requestedAt: string | null;
    uploadedAt: string | null;
    reviewedAt: string | null;
    fileName: string | null;
    contentType: string | null;
    fileSize: number | null;
};

type GuideLink = { label: string; href: string };
type DocumentGuide = { body: string; links: GuideLink[] };

const copy = {
    fr: {
        intro: "Photographiez les deux faces de votre carte, bien à plat et lisibles.",
        recto: "Recto",
        verso: "Verso",
        quality: "Bonne lumière · Pas de reflet · 4 coins visibles",
        pdfLink: "Un seul fichier PDF avec les deux faces ?",
        send: "Envoyer pour vérification",
        missingFront: "Il manque le recto",
        missingBack: "Il manque le verso",
        response: "Réponse sous 48 h ouvrables",
        whatsapp: "Une question ? Écrivez-nous",
        blurry: "Photo floue, reprenez-la",
        replace: "Remplacer",
        choose: "ou choisir un fichier",
        receivedTitle: "Dossier reçu",
        receivedBody: "Votre CNIE a bien été transmise. L’équipe KULHA! vérifie votre dossier.",
        eyebrow: "VOTRE DOCUMENT",
        sideCount: "{sent} sur 2",
        count: "{sent} sur {total} reçus",
        required: "Obligatoire",
        optional: "Facultatif",
        requested: "À transmettre",
        submitted: "Reçu · en vérification",
        accepted: "Validé",
        choose: "Choisir un fichier",
        camera: "Prendre une photo",
        replace: "Remplacer le fichier",
        drag: "Photographiez le recto puis le verso",
        formats: "Photo guidée des deux faces ou PDF · 10 Mo maximum",
        size: "Mo",
        saved: "Votre progression est enregistrée.",
        waiting: "L’équipe KULHA! vous prévient par e-mail dès que le statut change.",
        request: "Message de l’équipe KULHA!",
        due: "À transmettre avant le",
        sent: "Envoyé le",
        error: "Impossible de charger vos documents.",
        uploadError: "Le fichier n’a pas pu être envoyé.",
        tooLarge: "Le fichier dépasse 10 Mo.",
        invalid: "Choisissez un fichier PDF, JPG ou PNG.",
        uploading: "Envoi du document…",
        retry: "Réessayer",
        complete: "Merci, tout est envoyé",
        completeLead: "L’équipe KULHA! vérifie vos pièces. Vous recevrez un e-mail dès que leur statut change.",
        acceptedNote: "Document vérifié par l’équipe KULHA!",
        whereGet: "À propos du document",
        backToList: "Retour à la liste des documents",
        addOptional: "Ajouter",
        underReview: "Reçu · en vérification",
        notSent: "À transmettre",
        openGuide: "Ouvrir le service officiel",
        empty: "Aucun document n’est actuellement demandé.",
    },
    en: {
        intro: "Photograph both sides of your card, flat and clearly visible.",
        recto: "Front",
        verso: "Back",
        quality: "Good light · No glare · All 4 corners visible",
        pdfLink: "One PDF file containing both sides?",
        send: "Submit for verification",
        missingFront: "Front side is missing",
        missingBack: "Back side is missing",
        response: "Reply within 48 business hours",
        whatsapp: "Questions? Message us",
        blurry: "Photo is blurry. Please retake it.",
        replace: "Replace",
        choose: "or choose a file",
        receivedTitle: "Application received",
        receivedBody: "Your CNIE has been submitted. The KULHA! team is reviewing your application.",
        eyebrow: "YOUR DOCUMENT",
        sideCount: "{sent} of 2",
        count: "{sent} of {total} received",
        required: "Required",
        optional: "Optional",
        requested: "To submit",
        submitted: "Received · under review",
        accepted: "Accepted",
        choose: "Choose a file",
        camera: "Take a photo",
        replace: "Replace file",
        drag: "Photograph the front, then the back",
        formats: "Guided two-side camera capture or PDF · 10 MB maximum",
        size: "MB",
        saved: "Your progress is saved.",
        waiting: "The KULHA! team will email you when a status changes.",
        request: "Message from the KULHA! team",
        due: "Please submit by",
        sent: "Submitted",
        error: "Could not load your documents.",
        uploadError: "The file could not be uploaded.",
        tooLarge: "The file exceeds 10 MB.",
        invalid: "Choose a PDF, JPG or PNG file.",
        uploading: "Uploading document…",
        retry: "Try again",
        complete: "Thank you, everything has been submitted",
        completeLead: "The KULHA! team is reviewing your documents. We will email you when a status changes.",
        acceptedNote: "Reviewed by the KULHA! team",
        whereGet: "Where to get this document",
        backToList: "Back to document list",
        addOptional: "Add",
        underReview: "Received · under review",
        notSent: "To submit",
        openGuide: "Open official service",
        empty: "No documents are currently requested.",
    },
    ar: {
        intro: "التقط صورة واضحة لوجهي بطاقتك وهي مستوية.",
        recto: "الوجه الأمامي",
        verso: "الوجه الخلفي",
        quality: "إضاءة جيدة · دون انعكاس · ظهور الزوايا الأربع",
        pdfLink: "لديك ملف PDF واحد يحتوي على الوجهين؟",
        send: "إرسال للتحقق",
        missingFront: "الوجه الأمامي غير مرفق",
        missingBack: "الوجه الخلفي غير مرفق",
        response: "الرد خلال 48 ساعة عمل",
        whatsapp: "لديك سؤال؟ راسلنا",
        replace: "استبدال",
        choose: "أو اختر ملفاً",
        receivedTitle: "تم استلام الملف",
        receivedBody: "تم إرسال بطاقتك الوطنية. يعمل فريق KULHA! على مراجعة ملفك.",
        eyebrow: "وثيقتك",
        sideCount: "{sent} من أصل 2",
        count: "تم استلام {sent} من أصل {total}",
        required: "إلزامي",
        optional: "اختياري",
        requested: "بانتظار الإرسال",
        submitted: "تم الاستلام · قيد المراجعة",
        accepted: "تم القبول",
        choose: "اختر ملفاً",
        camera: "التقط صورة",
        replace: "استبدال الملف",
        drag: "صوّر الوجه الأمامي ثم الخلفي",
        formats: "تصوير موجّه للوجهين أو ملف PDF · 10 ميغابايت كحد أقصى",
        size: "ميغابايت",
        saved: "يتم حفظ تقدمك.",
        waiting: "سنرسل إليك بريداً إلكترونياً عند تغيير حالة الوثيقة.",
        request: "رسالة من فريق KULHA!",
        due: "يرجى الإرسال قبل",
        sent: "تاريخ الإرسال",
        error: "تعذر تحميل الوثائق.",
        uploadError: "تعذر رفع الملف.",
        tooLarge: "حجم الملف يتجاوز 10 ميغابايت.",
        invalid: "اختر ملف PDF أو JPG أو PNG.",
        uploading: "جارٍ رفع الوثيقة…",
        retry: "إعادة المحاولة",
        complete: "شكراً، تم إرسال جميع الوثائق",
        completeLead: "يراجع فريق KULHA! وثائقك وسنرسل إليك بريداً إلكترونياً عند تغيير حالتها.",
        acceptedNote: "تم التحقق من الوثيقة من قبل فريق KULHA!",
        whereGet: "من أين تحصل على هذه الوثيقة؟",
        backToList: "العودة إلى قائمة الوثائق",
        addOptional: "إضافة",
        underReview: "تم الاستلام · قيد المراجعة",
        notSent: "بانتظار الإرسال",
        openGuide: "فتح الخدمة الرسمية",
        empty: "لا توجد وثائق مطلوبة حالياً.",
    },
} as const;

const guides: Record<SiteLocale, Record<string, DocumentGuide>> = {
    fr: {
        CNIE: {
            body: "La CNIE ne se télécharge pas depuis un portail public. Photographiez ou scannez les deux faces de votre carte en cours de validité. Les quatre coins, la photo, le nom et le numéro doivent être lisibles. Avec l’identité numérique activée, l’application officielle permet aussi de créer un justificatif PDF signé.",
            links: [{ label: "Mon Identité Numérique (DGSN)", href: "https://www.identitenumerique.ma/" }],
        },
        RC: {
            body: "Demandez le certificat d’immatriculation au Registre du Commerce (formulaire C1) ou une copie des inscriptions (C4). DirectInfo permet de consulter les informations légales et d’accéder aux services documentaires de l’OMPIC.",
            links: [
                { label: "DirectInfo – OMPIC", href: "https://www.directinfo.ma/lien" },
                { label: "Formulaires du Registre du Commerce (C1 / C4)", href: "https://www.ompic.ma/fr/rcc/formulaires-rcc" },
            ],
        },
        ICE: {
            body: "Pour une entreprise déjà immatriculée, l’OMPIC indique que l’ICE peut être obtenu via la plateforme ice.gov.ma. Pour une nouvelle société, il figure sur le certificat négatif ; pour une personne physique nouvellement inscrite, il figure sur le bulletin IF/TP.",
            links: [
                { label: "Plateforme ICE", href: "https://www.ice.gov.ma/" },
                { label: "Explications officielles de l’OMPIC", href: "https://www.ompic.ma/fr/identifiant-commun-de-lentreprise" },
            ],
        },
        PATENTE: {
            body: "L’attestation d’inscription à la Taxe Professionnelle peut être consultée et téléchargée dans l’application officielle DARIBATI pour les adhérents aux téléservices SIMPL de la DGI.",
            links: [
                { label: "DARIBATI – informations de la DGI", href: "https://www.finances.gov.ma/fr/Pages/detail-actualite.aspx?fiche=4733" },
                { label: "Téléservices SIMPL – DGI", href: "https://www.tax.gov.ma/wps/portal/DGI/Teleservices/" },
            ],
        },
        DEFAULT: {
            body: "Consultez le message de l’équipe KULHA! ci-dessus. Si le document concerne une autorisation ou une attestation administrative, demandez-le auprès de l’organisme qui l’a délivré.",
            links: [],
        },
    },
    en: {
        CNIE: {
            body: "A CNIE is not downloaded from a public portal. Photograph or scan both sides of your valid card. Keep all four corners, your photo, full name and card number readable. If you have activated digital identity, the official app can also create a signed identity PDF.",
            links: [{ label: "Mon Identité Numérique (DGSN)", href: "https://www.identitenumerique.ma/" }],
        },
        RC: {
            body: "Request a Commercial Register certificate (form C1) or a copy of register entries (C4). DirectInfo provides access to company legal information and OMPIC document services.",
            links: [
                { label: "DirectInfo – OMPIC", href: "https://www.directinfo.ma/lien" },
                { label: "Commercial Register forms (C1 / C4)", href: "https://www.ompic.ma/fr/rcc/formulaires-rcc" },
            ],
        },
        ICE: {
            body: "For an existing registered business, OMPIC says the ICE can be obtained through ice.gov.ma. For a new company, it appears on the negative certificate; for a newly registered individual business, it appears on the IF/TP bulletin.",
            links: [
                { label: "ICE platform", href: "https://www.ice.gov.ma/" },
                { label: "Official OMPIC guidance", href: "https://www.ompic.ma/fr/identifiant-commun-de-lentreprise" },
            ],
        },
        PATENTE: {
            body: "DGI says SIMPL subscribers can consult and download the Professional Tax registration certificate in the official DARIBATI app.",
            links: [
                { label: "DARIBATI – DGI information", href: "https://www.finances.gov.ma/fr/Pages/detail-actualite.aspx?fiche=4733" },
                { label: "DGI SIMPL e-services", href: "https://www.tax.gov.ma/wps/portal/DGI/Teleservices/" },
            ],
        },
        DEFAULT: {
            body: "Check the KULHA! team message above. For an administrative certificate or permit, request it from the authority that issued it.",
            links: [],
        },
    },
    ar: {
        CNIE: {
            body: "لا يتم تنزيل البطاقة الوطنية من بوابة عامة. التقط صورة واضحة لوجهي بطاقة صالحة، مع ظهور الزوايا الأربع والصورة والاسم الكامل ورقم البطاقة. ويمكن لتطبيق الهوية الرقمية الرسمي إنشاء وثيقة هوية بصيغة PDF موقعة.",
            links: [{ label: "هويتي الرقمية – المديرية العامة للأمن الوطني", href: "https://www.identitenumerique.ma/" }],
        },
        RC: {
            body: "اطلب شهادة التسجيل في السجل التجاري (النموذج C1) أو نسخة من بيانات السجل (C4). تتيح منصة DirectInfo الاطلاع على المعلومات القانونية للشركات وخدمات الوثائق التابعة لـ OMPIC.",
            links: [
                { label: "DirectInfo – OMPIC", href: "https://www.directinfo.ma/lien" },
                { label: "نماذج السجل التجاري C1 / C4", href: "https://www.ompic.ma/fr/rcc/formulaires-rcc" },
            ],
        },
        ICE: {
            body: "بالنسبة للمقاولات المسجلة، توضح OMPIC أنه يمكن الحصول على ICE عبر منصة ice.gov.ma. ويظهر رقم الشركات الجديدة في الشهادة السلبية، وللأشخاص الذاتيين الجدد في نشرة IF/TP.",
            links: [
                { label: "منصة ICE", href: "https://www.ice.gov.ma/" },
                { label: "توضيحات OMPIC الرسمية", href: "https://www.ompic.ma/fr/identifiant-commun-de-lentreprise" },
            ],
        },
        PATENTE: {
            body: "توضح إدارة الضرائب أن المنخرطين في خدمات SIMPL يمكنهم الاطلاع على شهادة التسجيل في الضريبة المهنية وتنزيلها عبر تطبيق DARIBATI الرسمي.",
            links: [
                { label: "DARIBATI – معلومات إدارة الضرائب", href: "https://www.finances.gov.ma/fr/Pages/detail-actualite.aspx?fiche=4733" },
                { label: "خدمات SIMPL – إدارة الضرائب", href: "https://www.tax.gov.ma/wps/portal/DGI/Teleservices/" },
            ],
        },
        DEFAULT: {
            body: "راجع رسالة فريق KULHA! أعلاه. بالنسبة إلى أي شهادة أو ترخيص إداري، اطلبه من الجهة التي أصدرته.",
            links: [],
        },
    },
};

function guideFor(code: string, locale: SiteLocale): DocumentGuide {
    return guides[locale][code] ?? guides[locale].DEFAULT;
}

function shortLabel(document: Requirement) {
    const known: Record<string, string> = { CNIE: "CNIE", RC: "RC", ICE: "ICE", PATENTE: "Patente" };
    return known[document.code] ?? document.title;
}

function formatDate(value: string | null, locale: SiteLocale) {
    if (!value) return "";
    return new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : locale === "en" ? "en-MA" : "fr-MA", {
        timeZone: "Africa/Casablanca", day: "numeric", month: "short", year: "numeric",
    }).format(new Date(value));
}

function formatSize(bytes: number | null, unit: string) {
    if (!bytes) return "";
    return (bytes / (1024 * 1024)).toFixed(1) + " " + unit;
}

function encodeBase64(bytes: Uint8Array) {
    let binary = "";
    const chunkSize = 0x8000;
    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
    }
    return btoa(binary);
}

function fileType(file: File) {
    if (file.type === "application/pdf" || file.type === "image/jpeg" || file.type === "image/png") return file.type;
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (extension === "pdf") return "application/pdf";
    if (extension === "jpg" || extension === "jpeg") return "image/jpeg";
    if (extension === "png") return "image/png";
    return "";
}

export function MerchantDocumentCenter({ locale, embedded = false, onWorkflowStatusChange }: { locale: SiteLocale; embedded?: boolean; onWorkflowStatusChange?: (status: "ACTION_REQUIRED" | "RECEIVED" | "ACCEPTED") => void }) {
    const t = copy[locale];
    const [documents, setDocuments] = useState<Requirement[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [uploadingId, setUploadingId] = useState<string | null>(null);
    const [uploadError, setUploadError] = useState<{ id: string; message: string } | null>(null);
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const [activeId, setActiveId] = useState<string | null>(null);

    const [cnieFront, setCnieFront] = useState<File | null>(null);
    const [cnieBack, setCnieBack] = useState<File | null>(null);
    const [cniePdf, setCniePdf] = useState<File | null>(null);
    const [frontPreview, setFrontPreview] = useState<string | null>(null);
    const [backPreview, setBackPreview] = useState<string | null>(null);

    const refresh = useCallback(async () => {
        setLoadError(null);
        try {
            const result = await api.get<Requirement[]>("/merchants/me/documents");
            setDocuments(result);
        } catch (error) {
            setLoadError(describeError(error) || t.error);
        } finally {
            setLoading(false);
        }
    }, [t.error]);

    useEffect(() => { void refresh(); }, [refresh]);

    async function upload(document: Requirement, file: File | undefined) {
        if (!file) return;
        setUploadError(null);
        if (file.size > 10 * 1024 * 1024) {
            setUploadError({ id: document.id, message: t.tooLarge });
            return;
        }
        const contentType = fileType(file);
        if (!contentType) {
            setUploadError({ id: document.id, message: t.invalid });
            return;
        }

        setUploadingId(document.id);
        try {
            const bytes = new Uint8Array(await file.arrayBuffer());
            await api.post("/merchants/me/documents/" + document.id + "/upload", {
                fileName: file.name,
                contentType,
                contentBase64: encodeBase64(bytes),
            }, { timeoutMs: 60_000 });
            setActiveId(null);
            await refresh();
        } catch (error) {
            setUploadError({ id: document.id, message: describeError(error) || t.uploadError });
        } finally {
            setUploadingId(null);
        }
    }

    function onInputChange(document: Requirement, event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        void upload(document, file);
        event.target.value = "";
    }


    function setCnieSide(side: "front" | "back", file?: File) {
        if (!file) return;
        setCniePdf(null);
        if (file.size > 10 * 1024 * 1024) {
            setUploadError({ id: activeDocument?.id ?? "", message: t.tooLarge });
            return;
        }
        if (!file.type.startsWith("image/")) {
            setUploadError({ id: activeDocument?.id ?? "", message: t.invalid });
            return;
        }
        setUploadError(null);
        if (side === "front") { if (frontPreview) URL.revokeObjectURL(frontPreview); setFrontPreview(URL.createObjectURL(file)); setCnieFront(file); }
        else { if (backPreview) URL.revokeObjectURL(backPreview); setBackPreview(URL.createObjectURL(file)); setCnieBack(file); }
    }

    async function submitCnie(requirement: Requirement) {
        if (cniePdf) {
            await upload(requirement, cniePdf);
            return;
        }
        if (!cnieFront || !cnieBack) return;
        setUploadingId(requirement.id);
        setUploadError(null);
        try {
            const [front, back] = await Promise.all([createImageBitmap(cnieFront), createImageBitmap(cnieBack)]);
            const targetWidth = 1800;
            const scale = Math.min(1, targetWidth / Math.max(front.width, back.width));
            const width = Math.round(Math.max(front.width, back.width) * scale);
            const frontHeight = Math.round(front.height * scale);
            const backHeight = Math.round(back.height * scale);
            const canvas = window.document.createElement("canvas");
            canvas.width = width;
            canvas.height = frontHeight + backHeight + 24;
            const context = canvas.getContext("2d");
            if (!context) throw new Error("Canvas unavailable");
            context.fillStyle = "#ffffff";
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(front, 0, 0, width, frontHeight);
            context.drawImage(back, 0, frontHeight + 24, width, backHeight);
            const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("Image conversion failed")), "image/jpeg", 0.9));
            front.close(); back.close();
            const combined = new File([blob], "cnie-recto-verso.jpg", { type: "image/jpeg" });
            const bytes = new Uint8Array(await combined.arrayBuffer());
            await api.post("/merchants/me/documents/" + requirement.id + "/upload", {
                fileName: combined.name, contentType: "image/jpeg", contentBase64: encodeBase64(bytes),
            }, { timeoutMs: 60_000 });
            if (frontPreview) URL.revokeObjectURL(frontPreview);
            if (backPreview) URL.revokeObjectURL(backPreview);
            setFrontPreview(null); setBackPreview(null);
            setCnieFront(null); setCnieBack(null); setCniePdf(null);
            await refresh();
        } catch (error) {
            setUploadError({ id: requirement.id, message: describeError(error) || t.uploadError });
        } finally {
            setUploadingId(null);
        }
    }

    const required = documents.filter((item) => item.required);
    const received = required.filter((item) => item.status !== "REQUESTED").length;
    const allRequiredReceived = required.length > 0 && received === required.length;
    const activeDocument = documents.find((item) => item.id === activeId)
        ?? documents.find((item) => item.status === "REQUESTED" && item.required)
        ?? documents[0];
    const workflowStatus = required.some((item) => item.status === "REQUESTED")
        ? "ACTION_REQUIRED" as const
        : required.length > 0 && required.every((item) => item.status === "ACCEPTED")
            ? "ACCEPTED" as const
            : "RECEIVED" as const;
    useEffect(() => { onWorkflowStatusChange?.(workflowStatus); }, [onWorkflowStatusChange, workflowStatus]);
    const showOverview = allRequiredReceived && activeId === null && activeDocument?.code !== "CNIE";
    const inputId = activeDocument ? "merchant-document-" + activeDocument.id : "merchant-document-empty";
    const activeGuide = activeDocument ? guideFor(activeDocument.code, locale) : null;

    return (
        <section className={styles.panel + (embedded ? " " + styles.embedded : "")} aria-label={t.eyebrow} dir={locale === "ar" ? "rtl" : "ltr"}>
            <div className={styles.header}>
                <div>
                    <span className={styles.eyebrow}>{t.eyebrow}</span>
                    <span className={styles.count}>{activeDocument?.code === "CNIE" ? t.sideCount.replace("{sent}", String(cniePdf || (cnieFront && cnieBack) ? 2 : cnieFront || cnieBack ? 1 : 0)) : t.count.replace("{sent}", String(received)).replace("{total}", String(required.length))}</span>
                </div>
            </div>

            {loading && <div className={styles.loading} aria-busy="true"><span /><span /></div>}
            {loadError && <div className={styles.errorState} role="alert"><AlertCircle size={18} />{loadError}<button type="button" onClick={() => { setLoading(true); void refresh(); }}>{t.retry}</button></div>}

            {!loading && !loadError && documents.length === 0 && <p className={styles.empty}>{t.empty}</p>}

            {!loading && !loadError && activeDocument?.code === "CNIE" && activeDocument.status === "SUBMITTED" && (
                <div className={styles.receivedScreen}>
                    <CheckCircle2 size={28} />
                    <div><h2>{t.receivedTitle}</h2><p>{t.receivedBody}</p><strong>{t.response}</strong></div>
                </div>
            )}

            {!loading && !loadError && !showOverview && activeDocument && activeGuide && activeDocument.status !== "SUBMITTED" && (
                <>
                    {allRequiredReceived && <button type="button" className={styles.backToList} onClick={() => setActiveId(null)}>← {t.backToList}</button>}
                    {documents.length > 1 && (
                        <nav className={styles.documentNav} aria-label={t.eyebrow}>
                            {documents.map((document, index) => (
                                <button
                                    type="button"
                                    key={document.id}
                                    className={styles.documentTab + (activeDocument.id === document.id ? " " + styles.activeTab : "")}
                                    aria-pressed={activeDocument.id === document.id}
                                    onClick={() => setActiveId(document.id)}
                                >
                                    <span className={styles.tabNumber}>{document.status === "ACCEPTED" ? "✓" : String(index + 1).padStart(2, "0")}</span>
                                    <span>{shortLabel(document)}</span>
                                </button>
                            ))}
                        </nav>
                    )}

                    <article className={styles.activeDocument}>
                        <header className={styles.documentHeader}>
                            <div>
                                <div className={styles.titleLine}>
                                    <h2 id="merchant-documents-title">{activeDocument.title}</h2>
                                    {documents.length > 1 && <span className={activeDocument.required ? styles.required : styles.optional}>{activeDocument.required ? t.required : t.optional}</span>}
                                </div>
                                
                            </div>

                        </header>

                        {activeDocument.code !== "CNIE" && (activeDocument.requestMessage || activeDocument.instructions) && (
                            <div className={activeDocument.requestMessage ? styles.requestMessage : styles.instructions}>
                                {activeDocument.requestMessage && <strong>{t.request}</strong>}
                                <p>{activeDocument.requestMessage || activeDocument.instructions}</p>
                            </div>
                        )}
                        {activeDocument.code !== "CNIE" && activeDocument.dueAt && <p className={styles.due}><Clock3 size={14} />{t.due} {formatDate(activeDocument.dueAt, locale)}</p>}

                        {activeDocument.code !== "CNIE" && <section className={styles.sourceGuide} aria-labelledby="document-source-title">
                            <strong id="document-source-title">{t.whereGet}</strong>
                            <p>{activeGuide.body}</p>
                            {activeGuide.links.length > 0 && (
                                <div className={styles.sourceLinks}>
                                    {activeGuide.links.map((link) => <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>)}
                                </div>
                            )}
                        </section>}

                        {activeDocument.fileName && (
                            <div className={styles.fileRow}>
                                <span className={styles.fileBadge}>{activeDocument.contentType === "image/png" ? "PNG" : activeDocument.contentType === "image/jpeg" ? "JPG" : "PDF"}</span>
                                <div className={styles.fileInfo}>
                                    <strong>{activeDocument.fileName}</strong>
                                    <small>{formatSize(activeDocument.fileSize, t.size)}{activeDocument.uploadedAt ? " · " + t.sent + " " + formatDate(activeDocument.uploadedAt, locale) : ""}</small>
                                </div>
                                {activeDocument.status === "ACCEPTED" && <ShieldCheck size={18} className={styles.fileAccepted} />}
                            </div>
                        )}

                        {activeDocument.status === "ACCEPTED" ? (
                            <p className={styles.acceptedNote}><CheckCircle2 size={15} />{t.acceptedNote}</p>
                        ) : activeDocument.code === "CNIE" ? (
                            <div className={styles.cnieFlow}>
                                <p className={styles.cnieInstruction}>{t.intro}</p>
                                <div className={styles.cnieSlots}>
                                    {(["front", "back"] as const).map(side => {
                                        const file = side === "front" ? cnieFront : cnieBack;
                                        const label = side === "front" ? t.recto : t.verso;
                                        const input = "cnie-" + side + "-" + activeDocument.id;
                                        return <div className={styles.cnieSlot + (uploadError?.id === activeDocument.id ? " " + styles.slotError : "")} key={side}>
                                            <div className={styles.slotPreview}>{(side === "front" ? frontPreview : backPreview) ? <img src={(side === "front" ? frontPreview : backPreview) ?? undefined} alt={label} /> : <FileText size={28} />}<strong>{label}</strong>{file && <span>{file.name}</span>}{uploadError?.id === activeDocument.id && <small>{uploadError.message}</small>}</div>
                                            <label className={styles.primaryButton} htmlFor={input}><Camera size={17}/>{file ? t.replace : t.camera}</label>
                                            <input id={input} className={styles.fileInput} type="file" accept="image/*" capture="environment" onChange={event => { setCnieSide(side, event.target.files?.[0]); event.target.value = ""; }} />
                                            <label className={styles.tertiaryButton} htmlFor={input + "-file"}>{t.choose}</label>
                                            <input id={input + "-file"} className={styles.fileInput} type="file" accept="image/*" onChange={event => { setCnieSide(side, event.target.files?.[0]); event.target.value = ""; }} />
                                        </div>;
                                    })}
                                </div>
                                <p className={styles.qualityChecks}><CheckCircle2 size={16}/>{t.quality}</p>
                                <label className={styles.tertiaryButton} htmlFor="cnie-pdf-input">{t.pdfLink}</label>
                                <input id="cnie-pdf-input" className={styles.fileInput} type="file" accept="application/pdf,.pdf" onChange={event => { const file = event.target.files?.[0]; if(file && file.type === "application/pdf" && file.size <= 10*1024*1024){setCniePdf(file);if(frontPreview)URL.revokeObjectURL(frontPreview);if(backPreview)URL.revokeObjectURL(backPreview);setFrontPreview(null);setBackPreview(null);setCnieFront(null);setCnieBack(null);setUploadError(null);} else if(file){setUploadError({id:activeDocument.id,message:file.size > 10*1024*1024 ? t.tooLarge : t.invalid});} event.target.value=""; }} />
                                {uploadError?.id === activeDocument.id && <p className={styles.uploadError} role="alert"><AlertCircle size={15}/>{uploadError.message}</p>}
                                <div className={styles.submitCnie}>
                                    <button type="button" className={styles.primaryButton} disabled={uploadingId === activeDocument.id || (!cniePdf && (!cnieFront || !cnieBack))} onClick={() => void submitCnie(activeDocument)}>{uploadingId === activeDocument.id ? t.uploading : t.send}</button>
                                    {!cniePdf && (!cnieFront || !cnieBack) && <small>{!cnieFront ? t.missingFront : t.missingBack}</small>}
                                    {uploadingId === activeDocument.id && <div className={styles.progressTrack}><span/></div>}
                                </div>
                                <footer className={styles.cnieFooter}><strong>{t.response}</strong><span>{t.whatsapp}</span></footer>
                            </div>
                        ) : (
                            <div className={styles.dropzone + (draggingId === activeDocument.id ? " " + styles.dragging : "")}
                                onDragOver={(event) => { event.preventDefault(); setDraggingId(activeDocument.id); }}
                                onDragLeave={() => setDraggingId(null)}
                                onDrop={(event) => { event.preventDefault(); setDraggingId(null); void upload(activeDocument, event.dataTransfer.files[0]); }}>
                                <UploadCloud size={24}/><strong>{uploadingId === activeDocument.id ? t.uploading : t.drag}</strong><span>{t.formats}</span>
                                <div className={styles.uploadActions}>
                                    <label className={styles.secondaryButton} htmlFor={inputId}>{activeDocument.fileName ? t.replace : t.choose}</label>
                                    <input id={inputId} className={styles.fileInput} type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={(event) => onInputChange(activeDocument, event)} disabled={uploadingId === activeDocument.id}/>
                                </div>
                            </div>
                        )}
                        {uploadError?.id === activeDocument.id && <p className={styles.uploadError} role="alert"><AlertCircle size={15} />{uploadError.message}</p>}
                    </article>

                    
                </>
            )}
        </section>
    );
}
