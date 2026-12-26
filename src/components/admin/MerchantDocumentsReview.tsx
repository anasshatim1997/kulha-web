"use client";

import { casablancaTimeZone } from "@/lib/time/casablanca";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import { AlertCircle, CalendarClock, Check, ExternalLink, FileText, Plus, RotateCcw, X } from "lucide-react";
import { api } from "@/lib/api/client";
import { describeError } from "@/lib/api/errors";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import styles from "./MerchantDocumentsReview.module.css";

type TeamMessage = { message: string; authorFirstName: string; createdAt: string };
type Requirement = {
    id: string; code: string; title: string; instructions: string | null; required: boolean;
    status: "REQUESTED" | "SUBMITTED" | "ACCEPTED"; requestMessage: string | null;
    dueAt: string | null; requestedAt: string | null; uploadedAt: string | null; reviewedAt: string | null;
    fileName: string | null; contentType: string | null; fileSize: number | null;
};
type RequestPreset = { code: string; title: string };

export type DocumentLike = Pick<Requirement, "title" | "required" | "status" | "uploadedAt">;
export type DocumentSummary = {
    state: "review" | "waiting" | "complete" | "none";
    submittedTitle?: string;
    uploadedAt?: string;
};

/** One-glance state of a merchant's file, used by the queue and the Today page. */
export function summarizeDocuments(items: DocumentLike[]): DocumentSummary {
    const submitted = items.find((item) => item.status === "SUBMITTED");
    if (submitted) return { state: "review", submittedTitle: submitted.title, uploadedAt: submitted.uploadedAt ?? undefined };
    const required = items.filter((item) => item.required);
    if (required.length && required.every((item) => item.status === "ACCEPTED")) return { state: "complete" };
    return { state: items.some((item) => item.status === "REQUESTED") ? "waiting" : "none" };
}

const presets: Record<SiteLocale, RequestPreset[]> = {
    fr: [
        { code: "REGISTRE_COMMERCE", title: "Registre de commerce" },
        { code: "ICE", title: "ICE" },
        { code: "PATENTE", title: "Patente" },
        { code: "CNIE", title: "Carte nationale d’identité (CNIE)" },
    ],
    en: [
        { code: "REGISTRE_COMMERCE", title: "Commercial register" },
        { code: "ICE", title: "ICE" },
        { code: "PATENTE", title: "Business tax certificate" },
        { code: "CNIE", title: "National identity card" },
    ],
    ar: [
        { code: "REGISTRE_COMMERCE", title: "السجل التجاري" },
        { code: "ICE", title: "ICE" },
        { code: "PATENTE", title: "البطاقة المهنية" },
        { code: "CNIE", title: "بطاقة التعريف الوطنية" },
    ],
};

const copy = {
    fr: {
        title: "Pièces justificatives", lead: "Consultez les pièces transmises et vérifiez chaque justificatif.",
        required: "Obligatoire", optional: "Facultatif", requested: "En attente du commerçant",
        submitted: "Reçu · à vérifier", accepted: "Validé", open: "Ouvrir le fichier",
        accept: "Valider le document", requestAgain: "Demander un nouvel envoi",
        instructions: "Consigne au commerçant", due: "À transmettre avant le", note: "Expliquez ce qui doit être corrigé (obligatoire).",
        request: "Demander une pièce", alreadyRequested: "déjà demandée", messageRequired: "Ajoutez le message qui accompagnera les pièces demandées.", requestTitle: "Demander des pièces au commerçant",
        requestHint: "Sélectionnez les justificatifs nécessaires à cette demande.",
        alreadyReceived: "déjà reçue", message: "Message · un seul pour toute la demande",
        messagePlaceholder: "Bonjour, pour finaliser la vérification, merci de nous transmettre les pièces sélectionnées.",
        reasons: ["Photo floue", "Reflet", "Document expiré", "Mauvaise face", "Document manquant"],
        deadlineOptional: "facultatif", preview: "Ce que verra le commerçant", fromTeam: "équipe KULHA!",
        previewEmpty: "Votre message apparaîtra ici.", transmit: "À transmettre",
        send: "Envoyer la demande", cancel: "Annuler", selectOne: "Sélectionnez au moins une pièce.",
        empty: "Aucun document demandé.", loading: "Chargement…",
        load: "Impossible de charger les justificatifs.", error: "L’action n’a pas pu être enregistrée.",
        requestError: "La demande n’a pas pu être entièrement enregistrée. Vérifiez les pièces avant de la renvoyer.",
        progress: "{accepted} / {required} pièces obligatoires validées",
        file: "Fichier transmis", reviewNote: "Note de vérification (obligatoire en cas de refus)",
        pending: "À examiner", noFile: "Aucun fichier transmis pour le moment.",
    },
    en: {
        title: "Supporting documents", lead: "Review submitted files and verify each document.",
        required: "Required", optional: "Optional", requested: "Waiting for merchant",
        submitted: "Received · needs review", accepted: "Accepted", open: "Open file",
        accept: "Verify document", requestAgain: "Request a replacement",
        instructions: "Instructions for the merchant", due: "Submit before", note: "Explain what needs to change (required).",
        request: "Request a document", alreadyRequested: "already requested", messageRequired: "Add the message that will accompany the requested documents.", requestTitle: "Request documents from the merchant",
        requestHint: "Select the documents needed for this request.",
        alreadyReceived: "already received", message: "Message · one message for this request",
        messagePlaceholder: "Hello, to complete the review, please send us the selected documents.",
        reasons: ["Blurry photo", "Glare", "Expired document", "Wrong side", "Missing document"],
        deadlineOptional: "optional", preview: "What the merchant will see", fromTeam: "KULHA! team",
        previewEmpty: "Your message will appear here.", transmit: "Please submit",
        send: "Send request", cancel: "Cancel", selectOne: "Select at least one document.",
        empty: "No documents requested.", loading: "Loading…",
        load: "Could not load supporting documents.", error: "The action could not be saved.",
        requestError: "The request could not be fully saved. Review the document list before trying again.",
        progress: "{accepted} / {required} required documents accepted",
        file: "Submitted file", reviewNote: "Review note (required when refusing)",
        pending: "Needs review", noFile: "No file has been submitted yet.",
    },
    ar: {
        title: "الوثائق الداعمة", lead: "راجع الملفات المرسلة وتحقق من كل وثيقة.",
        required: "إلزامي", optional: "اختياري", requested: "بانتظار صاحب المتجر",
        submitted: "تم الاستلام · بحاجة إلى مراجعة", accepted: "مقبول", open: "فتح الملف",
        accept: "التحقق من الوثيقة", requestAgain: "طلب نسخة جديدة",
        instructions: "تعليمات لصاحب المتجر", due: "يرجى الإرسال قبل", note: "اشرح ما يجب تصحيحه (مطلوب).",
        request: "طلب وثيقة", alreadyRequested: "مطلوبة بالفعل", messageRequired: "أضف الرسالة التي سترافق طلب الوثائق.", requestTitle: "طلب وثائق من صاحب المتجر",
        requestHint: "حدد الوثائق المطلوبة في هذا الطلب.",
        alreadyReceived: "تم استلامها بالفعل", message: "رسالة · رسالة واحدة للطلب بالكامل",
        messagePlaceholder: "مرحباً، لإكمال المراجعة يرجى إرسال الوثائق المحددة.",
        reasons: ["صورة غير واضحة", "انعكاس الضوء", "وثيقة منتهية", "الوجه غير صحيح", "وثيقة مفقودة"],
        deadlineOptional: "اختياري", preview: "ما سيراه صاحب المتجر", fromTeam: "فريق KULHA!",
        previewEmpty: "ستظهر رسالتك هنا.", transmit: "يرجى الإرسال",
        send: "إرسال الطلب", cancel: "إلغاء", selectOne: "حدد وثيقة واحدة على الأقل.",
        empty: "لم يتم طلب أي وثائق.", loading: "جارٍ التحميل…",
        load: "تعذر تحميل الوثائق.", error: "تعذر حفظ الإجراء.",
        requestError: "تعذر حفظ الطلب بالكامل. راجع قائمة الوثائق قبل إعادة المحاولة.",
        progress: "تم قبول {accepted} من {required} وثائق إلزامية",
        file: "الملف المرسل", reviewNote: "ملاحظة المراجعة (مطلوبة عند الرفض)",
        pending: "قيد المراجعة", noFile: "لم يتم إرسال ملف بعد.",
    },
} as const;

type ReviewKey = "unreadable" | "incomplete" | "outdated" | "wrong";
type ReasonKey = "blurry" | "glare" | "expired" | "wrongSide" | "missing";
type TemplateKey = "standard" | "short" | "quality";
type FileKind = "photo" | "pdf" | "file";
type ListJoin = (values: string[]) => string;

/** Same order as the `reasons` labels in `copy`. */
const reasonKeys: ReasonKey[] = ["blurry", "glare", "expired", "wrongSide", "missing"];
const templateKeys: TemplateKey[] = ["standard", "short", "quality"];
const reviewKeys: ReviewKey[] = ["unreadable", "incomplete", "outdated", "wrong"];

/** What a good version of each requested document looks like, so the suggested message is specific. */
const docTips: Record<SiteLocale, Record<string, string>> = {
    fr: {
        REGISTRE_COMMERCE: "un extrait de registre de commerce récent, complet et lisible",
        ICE: "le certificat ICE avec le numéro bien lisible",
        PATENTE: "votre patente en cours de validité",
        CNIE: "le recto et le verso de votre CNIE, photo nette et sans reflet",
    },
    en: {
        REGISTRE_COMMERCE: "a recent, complete and readable commercial register extract",
        ICE: "your ICE certificate with the number clearly readable",
        PATENTE: "your current business tax certificate",
        CNIE: "both sides of your national ID card, sharp and glare-free",
    },
    ar: {
        REGISTRE_COMMERCE: "مستخرجاً حديثاً وكاملاً وواضحاً من السجل التجاري",
        ICE: "شهادة ICE مع رقم واضح",
        PATENTE: "البطاقة المهنية سارية المفعول",
        CNIE: "الوجهين الأمامي والخلفي لبطاقة التعريف الوطنية بصورة واضحة وبدون انعكاس",
    },
};

const suggestCopy = {
    fr: {
        greeting: "Bonjour,", title: "Suggestions", issuesLabel: "Problèmes constatés", remove: "Retirer",
        pick: "Sélectionnez des pièces pour obtenir des suggestions de message.",
        labels: { standard: "Demande standard", short: "Message court", quality: "Conseils de qualité" } as Record<TemplateKey, string>,
        standard: (list: string) => `pour finaliser la vérification de votre commerce, merci de nous transmettre : ${list}.`,
        short: (list: string) => `merci de nous envoyer : ${list}.`,
        quality: (list: string) => `nous avons besoin de : ${list}. Astuce : placez le document à plat, avec une bonne lumière et sans reflet, en vous assurant que tout le contenu est visible.`,
        issues: { blurry: "une photo floue", glare: "des reflets", expired: "un document expiré", wrongSide: "une mauvaise face du document", missing: "un document manquant" } as Record<ReasonKey, string>,
        issuesSentence: (list: string) => `Points à corriger : ${list}. Merci d’y veiller pour ce nouvel envoi.`,
        due: (d: string) => `Merci de transmettre le tout avant le ${d}.`,
        noteLabels: { unreadable: "Illisible", incomplete: "Incomplet", outdated: "Expiré", wrong: "Mauvais document" } as Record<ReviewKey, string>,
        note: (title: string, keys: ReviewKey[], kind: FileKind, list: ListJoin) => {
            const adj = keys.filter((key) => key !== "wrong") as Exclude<ReviewKey, "wrong">[];
            const wrong = keys.includes("wrong");
            const issues = list(adj.map((key) => ({ unreadable: "illisible", incomplete: "incomplet", outdated: "périmé" })[key]));
            const fixes = list(adj.map((key) => ({ unreadable: "nette", incomplete: "complète", outdated: "à jour" })[key]));
            return [
                wrong ? `Le fichier transmis ne correspond pas à « ${title} ».` : "",
                adj.length ? (wrong ? `De plus, il est ${issues}.` : `Le document « ${title} » ne peut pas être validé : il est ${issues}.`) : "",
                wrong ? (adj.length ? `Merci d’envoyer le bon document, dans une version ${fixes}.` : "Merci d’envoyer le bon document.") : `Merci de renvoyer une version ${fixes}.`,
                adj.includes("unreadable") ? (kind === "pdf" ? "Vérifiez que le PDF est net et complet." : kind === "photo" ? "Prenez la photo à plat, avec une bonne lumière et sans reflet." : "") : "",
            ].filter(Boolean).join(" ");
        },
    },
    en: {
        greeting: "Hello,", title: "Suggestions", issuesLabel: "Issues spotted", remove: "Remove",
        pick: "Select documents to get message suggestions.",
        labels: { standard: "Standard request", short: "Short message", quality: "Quality tips" } as Record<TemplateKey, string>,
        standard: (list: string) => `to complete the verification of your business, please send us: ${list}.`,
        short: (list: string) => `please send us: ${list}.`,
        quality: (list: string) => `we need: ${list}. Tip: lay the document flat, use good light with no glare, and make sure everything is visible.`,
        issues: { blurry: "a blurry photo", glare: "glare", expired: "an expired document", wrongSide: "the wrong side of the document", missing: "a missing document" } as Record<ReasonKey, string>,
        issuesSentence: (list: string) => `Issues to fix: ${list}. Please take care of these for the new submission.`,
        due: (d: string) => `Please send everything before ${d}.`,
        noteLabels: { unreadable: "Unreadable", incomplete: "Incomplete", outdated: "Expired", wrong: "Wrong document" } as Record<ReviewKey, string>,
        note: (title: string, keys: ReviewKey[], kind: FileKind, list: ListJoin) => {
            const adj = keys.filter((key) => key !== "wrong") as Exclude<ReviewKey, "wrong">[];
            const wrong = keys.includes("wrong");
            const issues = list(adj.map((key) => ({ unreadable: "hard to read", incomplete: "incomplete", outdated: "out of date" })[key]));
            const fixes = list(adj.map((key) => ({ unreadable: "sharp", incomplete: "complete", outdated: "up-to-date" })[key]));
            const article = /^[aeiou]/i.test(fixes) ? "an" : "a";
            return [
                wrong ? `The submitted file does not match “${title}”.` : "",
                adj.length ? (wrong ? `It is also ${issues}.` : `The document “${title}” cannot be validated: it is ${issues}.`) : "",
                wrong ? (adj.length ? `Please send the correct document, in ${article} ${fixes} version.` : "Please send the correct document.") : `Please send ${article} ${fixes} version.`,
                adj.includes("unreadable") ? (kind === "pdf" ? "Please make sure the PDF is sharp and complete." : kind === "photo" ? "Take the photo flat, in good light and without glare." : "") : "",
            ].filter(Boolean).join(" ");
        },
    },
    ar: {
        greeting: "مرحباً،", title: "اقتراحات", issuesLabel: "مشاكل ملاحظة", remove: "إزالة",
        pick: "حدد وثائق للحصول على اقتراحات للرسالة.",
        labels: { standard: "طلب عادي", short: "رسالة قصيرة", quality: "نصائح للجودة" } as Record<TemplateKey, string>,
        standard: (list: string) => `لإكمال التحقق من متجركم، يرجى إرسال: ${list}.`,
        short: (list: string) => `يرجى إرسال: ${list}.`,
        quality: (list: string) => `نحتاج إلى: ${list}. نصيحة: ضع الوثيقة على سطح مستوٍ مع إضاءة جيدة وبدون انعكاس، وتأكد من ظهور كامل المحتوى.`,
        issues: { blurry: "صورة غير واضحة", glare: "انعكاس الضوء", expired: "وثيقة منتهية", wrongSide: "وجه غير صحيح للوثيقة", missing: "وثيقة مفقودة" } as Record<ReasonKey, string>,
        issuesSentence: (list: string) => `نقاط يجب تصحيحها: ${list}. يرجى الانتباه لها عند الإرسال الجديد.`,
        due: (d: string) => `يرجى إرسال كل ذلك قبل ${d}.`,
        noteLabels: { unreadable: "غير واضح", incomplete: "غير مكتمل", outdated: "منتهية", wrong: "وثيقة خاطئة" } as Record<ReviewKey, string>,
        note: (title: string, keys: ReviewKey[], kind: FileKind, list: ListJoin) => {
            const adj = keys.filter((key) => key !== "wrong") as Exclude<ReviewKey, "wrong">[];
            const wrong = keys.includes("wrong");
            const issues = list(adj.map((key) => ({ unreadable: "صعوبة قراءتها", incomplete: "عدم اكتمالها", outdated: "انتهاء صلاحيتها" })[key]));
            const fixes = list(adj.map((key) => ({ unreadable: "واضحة", incomplete: "كاملة", outdated: "سارية المفعول" })[key]));
            return [
                wrong ? `الملف المرسل لا يطابق «${title}».` : "",
                adj.length ? (wrong ? `كما تعاني الوثيقة من: ${issues}.` : `لا يمكن اعتماد الوثيقة «${title}» للأسباب التالية: ${issues}.`) : "",
                wrong ? (adj.length ? `يرجى إرسال الوثيقة الصحيحة بنسخة ${fixes}.` : "يرجى إرسال الوثيقة الصحيحة.") : `يرجى إعادة إرسال نسخة ${fixes}.`,
                adj.includes("unreadable") ? (kind === "pdf" ? "تأكد من أن ملف PDF واضح وكامل." : kind === "photo" ? "يرجى تصوير الوثيقة على سطح مستوٍ مع إضاءة جيدة وبدون انعكاس." : "") : "",
            ].filter(Boolean).join(" ");
        },
    },
};

function fileKindOf(contentType: string | null): FileKind {
    return contentType === "application/pdf" ? "pdf" : contentType?.startsWith("image/") ? "photo" : "file";
}

/**
 * The generated part of a message is tracked so that toggling a bubble rewrites only that part:
 * anything the admin typed before or after it is kept.
 */
function swapGenerated(current: string, previous: string, next: string) {
    if (!previous) return next ? (current.trim() ? current.trimEnd() + " " + next : next) : current;
    if (current.includes(previous)) return current.replace(previous, () => next).replace(/ {2,}/g, " ").trim();
    return next;
}

/** A selectable bubble: once selected it cannot be clicked again, and its × removes it. */
function Chip({ label, selected, tone, removeLabel, onSelect, onRemove }: {
    label: string; selected: boolean; tone?: "issue"; removeLabel: string; onSelect: () => void; onRemove: () => void;
}) {
    return (
        <span className={styles.chip} data-selected={selected} data-tone={tone}>
            <button type="button" className={styles.chipMain} disabled={selected} aria-pressed={selected} onClick={onSelect}>
                {selected && <Check size={12} strokeWidth={3} aria-hidden="true" />}{label}
            </button>
            {selected && (
                <button type="button" className={styles.chipRemove} aria-label={removeLabel + " · " + label} title={removeLabel} onClick={onRemove}>
                    <X size={12} strokeWidth={3} aria-hidden="true" />
                </button>
            )}
        </span>
    );
}


function date(value: string | null, locale: SiteLocale) {
    if (!value) return "";
    return new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : locale === "en" ? "en-MA" : "fr-MA", {
        timeZone: casablancaTimeZone(value), day: "numeric", month: "short", year: "numeric",
    }).format(new Date(value));
}
function dateTime(value: string, locale: SiteLocale) {
    return new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : locale === "en" ? "en-MA" : "fr-MA", {
        timeZone: casablancaTimeZone(value), day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
    }).format(new Date(value));
}

export function MerchantDocumentsReview({
                                            merchantId, locale, onRequiredDocumentsReady, onItemsChange, children,
                                        }: {
    merchantId: string; locale: SiteLocale;
    onRequiredDocumentsReady?: (ready: boolean) => void;
    onItemsChange?: (items: DocumentLike[]) => void;
    /** Rendered above the document list, in the same column. */
    children?: ReactNode;
}) {
    const t = copy[locale];
    const extra = {
        fr: { newRequest: "Demander des pièces au commerçant", teamNote: "Consigne de l’équipe", replace: "Le message partagé actuellement visible sera remplacé par celui de cette demande.", noPreview: "Aperçu indisponible pour ce format.", select: "Sélectionnez une pièce pour l’afficher.", retry: "Réessayer" },
        en: { newRequest: "Request documents from the merchant", teamNote: "Team instruction", replace: "The currently shared message will be replaced by this request message.", noPreview: "No preview for this file type.", select: "Select a document to view it.", retry: "Retry" },
        ar: { newRequest: "طلب وثائق من صاحب المتجر", teamNote: "تعليمات الفريق", replace: "سيتم استبدال الرسالة الحالية بالرسالة الجديدة.", noPreview: "لا تتوفر معاينة لهذا النوع من الملفات.", select: "اختر وثيقة لعرضها.", retry: "إعادة المحاولة" },
    }[locale];

    const [items, setItems] = useState<Requirement[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [workingId, setWorkingId] = useState<string | null>(null);
    const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
    const [dueDates, setDueDates] = useState<Record<string, string>>({});
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [requestMode, setRequestMode] = useState(false);
    const [requestTypes, setRequestTypes] = useState<string[]>([]);
    const [requestDueDate, setRequestDueDate] = useState("");
    const [messageDraft, setMessageDraft] = useState("");
    const [teamMessage, setTeamMessage] = useState<TeamMessage | null>(null);
    const [requestTemplate, setRequestTemplate] = useState<TemplateKey | null>(null);
    const [requestReasons, setRequestReasons] = useState<ReasonKey[]>([]);
    const [noteReasons, setNoteReasons] = useState<Record<string, ReviewKey[]>>({});
    const generatedMessage = useRef("");
    const generatedNotes = useRef<Record<string, string>>({});

    const fetchDocuments = useCallback(() => Promise.all([
        api.get<Requirement[]>("/admin/merchants/" + merchantId + "/documents"),
        api.get<TeamMessage | undefined>("/admin/merchants/" + merchantId + "/document-message").catch(() => undefined),
    ]), [merchantId]);

    const refresh = useCallback(async () => {
        try {
            const [result, currentMessage] = await fetchDocuments();
            setError(null);
            setItems(result);
            setLoadFailed(false);
            setTeamMessage(currentMessage ?? null);
            onRequiredDocumentsReady?.(result.filter((item) => item.required).every((item) => item.status === "ACCEPTED"));
            onItemsChange?.(result);
        } catch (cause) {
            setLoadFailed(true);
            onRequiredDocumentsReady?.(false);
            setError(describeError(cause) || t.load);
        } finally {
            setLoading(false);
        }
    }, [fetchDocuments, onRequiredDocumentsReady, onItemsChange, t.load]);

    useEffect(() => {
        let active = true;
        fetchDocuments().then(([result, currentMessage]) => {
            if (!active) return;
            setError(null);
            setItems(result);
            setLoadFailed(false);
            setTeamMessage(currentMessage ?? null);
            onRequiredDocumentsReady?.(result.filter((item) => item.required).every((item) => item.status === "ACCEPTED"));
            onItemsChange?.(result);
        }).catch((cause) => {
            if (!active) return;
            setLoadFailed(true);
            onRequiredDocumentsReady?.(false);
            setError(describeError(cause) || t.load);
        }).finally(() => {
            if (active) setLoading(false);
        });
        return () => { active = false; };
    }, [fetchDocuments, onRequiredDocumentsReady, onItemsChange, t.load]);

    function toIsoDate(value: string) {
        return value ? new Date(value + "T23:59:59").toISOString() : null;
    }

    async function review(item: Requirement, action: "ACCEPT" | "REQUEST_REUPLOAD") {
        const note = draftNotes[item.id]?.trim() ?? "";
        if (action === "REQUEST_REUPLOAD" && !note) {
            setError(t.note);
            return;
        }
        setWorkingId(item.id);
        setError(null);
        try {
            await api.post("/admin/merchants/" + merchantId + "/documents/" + item.id + "/review", {
                action, note: action === "REQUEST_REUPLOAD" ? note : null,
                dueAt: action === "REQUEST_REUPLOAD" ? toIsoDate(dueDates[item.id] ?? "") : null,
            });
            setNoteReasons((current) => ({ ...current, [item.id]: [] }));
            setDraftNotes((current) => ({ ...current, [item.id]: "" }));
            generatedNotes.current[item.id] = "";
            await refresh();
        } catch {
            setError(t.error);
        } finally {
            setWorkingId(null);
        }
    }

    const existingForPreset = (preset: RequestPreset) => {
        const knownTitles = Object.values(presets).flatMap((list) => list.filter((entry) => entry.code === preset.code).map((entry) => entry.title.toLocaleLowerCase(locale)));
        return items.find((item) => {
            const codeMatch = item.code.toUpperCase().includes(preset.code);
            const title = item.title.toLocaleLowerCase(locale);
            const titleMatch = knownTitles.includes(title) || (preset.code === "CNIE" ? title.includes("cnie") || title.includes("identité") || title.includes("identity")
                : preset.code === "REGISTRE_COMMERCE" ? title.includes("registre") || title.includes("register")
                    : preset.code === "PATENTE" ? title.includes("patente") || title.includes("tax")
                        : /\bice\b/.test(title));
            return codeMatch || titleMatch;
        });
    };

    async function submitRequest(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!requestTypes.length) { setError(t.selectOne); return; }
        if (!messageDraft.trim()) { setError(t.messageRequired); return; }
        setWorkingId("request");
        setError(null);
        try {
            for (const code of requestTypes) {
                const preset = presets[locale].find((item) => item.code === code);
                /* Skip anything already created by an earlier, partly failed attempt. */
                if (!preset || existingForPreset(preset)) continue;
                await api.post("/admin/merchants/" + merchantId + "/documents", {
                    title: preset.title, instructions: null, required: true, dueAt: toIsoDate(requestDueDate),
                });
            }
            const saved = await api.post<TeamMessage>("/admin/merchants/" + merchantId + "/document-message", {
                message: messageDraft.trim(),
            });
            setTeamMessage(saved);
            setRequestMode(false);
            setRequestTypes([]);
            setRequestDueDate("");
            setRequestTemplate(null);
            setRequestReasons([]);
            generatedMessage.current = "";
            setMessageDraft("");
            await refresh();
        } catch {
            await refresh();
            setError(t.requestError);
        } finally {
            setWorkingId(null);
        }
    }

    function toggleRequestType(code: string) {
        setRequestTypes((current) => current.includes(code) ? current.filter((item) => item !== code) : [...current, code]);
    }

    const required = items.filter((item) => item.required);
    const accepted = required.filter((item) => item.status === "ACCEPTED").length;
    const selected = items.find((item) => item.id === selectedId) ?? items.find((item) => item.status === "SUBMITTED") ?? items[0] ?? null;
    const selectedTitles = requestTypes.map((code) => presets[locale].find((item) => item.code === code)?.title).filter(Boolean) as string[];
    const statusLabel = (status: Requirement["status"]) => status === "ACCEPTED" ? t.accepted : status === "SUBMITTED" ? t.pending : t.requested;
    const sc = suggestCopy[locale];
    const localeTag = locale === "ar" ? "ar-MA" : locale === "en" ? "en-MA" : "fr-MA";
    const listFormat = (values: string[]) => new Intl.ListFormat(localeTag, { style: "long", type: "conjunction" }).format(values);
    const requestTips = requestTypes.map((code) => docTips[locale][code]).filter(Boolean);
    const dueSentence = requestDueDate ? sc.due(date(requestDueDate + "T12:00:00", locale)) : "";
    const joinParts = (...parts: string[]) => parts.filter(Boolean).join(" ");
    /* One message built from everything selected: documents, style, issues and deadline. */
    const activeTemplate = selectedTitles.length ? requestTemplate : null;
    const intro = activeTemplate ? sc[activeTemplate](listFormat(activeTemplate === "standard" && requestTips.length ? requestTips : selectedTitles)) : "";
    const issuesText = requestReasons.length ? sc.issuesSentence(listFormat(reasonKeys.filter((key) => requestReasons.includes(key)).map((key) => sc.issues[key]))) : "";
    const composedMessage = intro || issuesText
        ? joinParts(intro ? sc.greeting : sc.greeting.replace(/[,،]$/, "."), intro, issuesText, dueSentence)
        : "";

    useEffect(() => {
        const previous = generatedMessage.current;
        if (composedMessage === previous) return;
        generatedMessage.current = composedMessage;
        setMessageDraft((current) => swapGenerated(current, previous, composedMessage).slice(0, 2000));
    }, [composedMessage]);

    function toggleNoteReason(item: Requirement, key: ReviewKey, on: boolean) {
        const current = noteReasons[item.id] ?? [];
        const keys = reviewKeys.filter((entry) => (entry === key ? on : current.includes(entry)));
        const next = keys.length ? sc.note(item.title, keys, fileKindOf(item.contentType), listFormat) : "";
        const previous = generatedNotes.current[item.id] ?? "";
        generatedNotes.current[item.id] = next;
        setNoteReasons((existing) => ({ ...existing, [item.id]: keys }));
        setDraftNotes((existing) => ({ ...existing, [item.id]: swapGenerated(existing[item.id] ?? "", previous, next).slice(0, 1000) }));
    }

    const fileUrl = selected ? "/api/bff/admin/merchants/" + merchantId + "/documents/" + selected.id + "/file" : "";

    return (
        <div className={styles.layout} dir={locale === "ar" ? "rtl" : "ltr"}>
            <div className={styles.listColumn}>
                {children}
                <section aria-labelledby="admin-documents-title">
                    <h3 id="admin-documents-title" className={styles.bandTitle}>
                        <span>{t.title}</span>
                        {!loading && !loadFailed && <small>{required.length ? t.progress.replace("{accepted}", String(accepted)).replace("{required}", String(required.length)) : t.empty}</small>}
                    </h3>
                    {loading && <p className={styles.quiet}>{t.loading}</p>}
                    {loadFailed && <p className={styles.quiet}><button type="button" className={styles.button} onClick={() => { setLoading(true); void refresh(); }}>{extra.retry}</button></p>}
                    {!loading && items.map((item) => (
                        <button type="button" key={item.id} className={styles.row} data-status={item.status}
                                aria-pressed={!requestMode && selected?.id === item.id}
                                onClick={() => { setSelectedId(item.id); setRequestMode(false); setError(null); }}>
                            <span className={styles.mark} aria-hidden="true">{item.status === "ACCEPTED" ? <Check size={14} strokeWidth={3} /> : item.status === "SUBMITTED" ? "!" : "…"}</span>
                            <span className={styles.rowCopy}>
                                <strong>{item.title}</strong>
                                <small>{item.uploadedAt ? t.file + " · " + dateTime(item.uploadedAt, locale) : item.dueAt ? t.due + " " + date(item.dueAt, locale) : t.noFile}{item.required ? "" : " · " + t.optional}</small>
                            </span>
                            <span className={styles.status}>{statusLabel(item.status)}</span>
                        </button>
                    ))}
                </section>
                {!loading && !loadFailed && (
                    <button type="button" className={styles.add} onClick={() => { setError(null); setRequestTypes([]); setRequestMode(true); }}>
                        <Plus size={16} />{t.request}
                    </button>
                )}
            </div>

            <div className={styles.viewer}>
                {error && <div className={styles.error} role="alert"><AlertCircle size={16} />{error}</div>}

                {!loading && !requestMode && !selected && <div className={styles.placeholder}><FileText size={28} /><p>{loadFailed ? t.load : t.empty}</p></div>}

                {!loading && !requestMode && selected && (
                    <article className={styles.document} key={selected.id}>
                        <header className={styles.viewerHeader}>
                            <h3>{selected.title}</h3>
                            {selected.fileName && (
                                <span>
                                    <bdi>{selected.fileName}</bdi>
                                    {selected.fileSize ? " · " + new Intl.NumberFormat(locale === "en" ? "en-MA" : locale === "ar" ? "ar-MA" : "fr-MA", { maximumFractionDigits: 1 }).format(selected.fileSize / 1048576) + " MB" : ""}
                                    <a href={fileUrl} target="_blank" rel="noreferrer"><ExternalLink size={13} />{t.open}</a>
                                </span>
                            )}
                        </header>
                        {!selected.fileName ? <div className={styles.placeholder}><FileText size={28} /><p>{t.noFile}</p></div>
                            : selected.contentType?.startsWith("image/") ? <div className={styles.preview}><Image src={fileUrl} alt={selected.title} width={1200} height={900} unoptimized /></div>
                                : selected.contentType === "application/pdf" ? <div className={styles.preview}><iframe src={fileUrl} title={selected.title} /></div>
                                    : <div className={styles.placeholder}><FileText size={28} /><p>{extra.noPreview}</p></div>}
                        {(selected.requestMessage || selected.instructions) && <p className={styles.instruction}><strong>{extra.teamNote}</strong>{selected.requestMessage || selected.instructions}</p>}
                        {selected.dueAt && <p className={styles.due}><CalendarClock size={14} />{t.due} {date(selected.dueAt, locale)}</p>}
                        {(selected.status === "SUBMITTED" || selected.status === "ACCEPTED") && (
                            <div className={styles.review}>
                                <div className={styles.reasons}>
                                    <span className={styles.suggestLabel}>{sc.title}</span>
                                    {reviewKeys.map((key) => {
                                        const on = (noteReasons[selected.id] ?? []).includes(key);
                                        return <Chip key={key} tone="issue" label={sc.noteLabels[key]} selected={on} removeLabel={sc.remove} onSelect={() => toggleNoteReason(selected, key, true)} onRemove={() => toggleNoteReason(selected, key, false)} />;
                                    })}
                                </div>
                                <label><span className="sr-only">{t.reviewNote}</span><textarea rows={2} maxLength={1000} value={draftNotes[selected.id] ?? ""} onChange={(event) => setDraftNotes((current) => ({ ...current, [selected.id]: event.target.value }))} placeholder={t.reviewNote} /></label>
                                <div className={styles.reviewActions}>
                                    {selected.status === "SUBMITTED" && <button type="button" className={styles.button} data-variant="confirm" disabled={workingId === selected.id} onClick={() => void review(selected, "ACCEPT")}><Check size={15} />{t.accept}</button>}
                                    <button type="button" className={styles.button} data-variant="danger" disabled={workingId === selected.id || !draftNotes[selected.id]?.trim()} onClick={() => void review(selected, "REQUEST_REUPLOAD")}><RotateCcw size={15} />{t.requestAgain}</button>
                                    <label className={styles.inlineDate}><span>{t.due}</span><input type="date" value={dueDates[selected.id] ?? ""} onChange={(event) => setDueDates((current) => ({ ...current, [selected.id]: event.target.value }))} /></label>
                                </div>
                            </div>
                        )}
                    </article>
                )}

                {!loading && requestMode && (
                    <form className={styles.wizard} onSubmit={(event) => void submitRequest(event)}>
                        <header className={styles.viewerHeader}>
                            <h3>{extra.newRequest}</h3>
                            <button type="button" className={styles.link} onClick={() => setRequestMode(false)}>{t.cancel}</button>
                        </header>
                        <div className={styles.wizardBody}>
                            <div className={styles.presets}>
                                {presets[locale].map((preset) => {
                                    const existing = existingForPreset(preset);
                                    const received = Boolean(existing && (existing.fileName || existing.status !== "REQUESTED"));
                                    const checked = requestTypes.includes(preset.code);
                                    return (
                                        <label key={preset.code} className={styles.preset} data-selected={checked} data-disabled={existing ? true : undefined}>
                                            <input type="checkbox" checked={checked} disabled={Boolean(existing) || workingId === "request"} onChange={() => toggleRequestType(preset.code)} />
                                            <span>{preset.title}{existing && <small>{received ? t.alreadyReceived : t.alreadyRequested}</small>}</span>
                                        </label>
                                    );
                                })}
                            </div>
                            <div className={styles.message}>
                                <strong>{t.message}</strong>
                                <div className={styles.suggestions}>
                                    <span className={styles.suggestLabel}>{sc.title}</span>
                                    {selectedTitles.length ? (
                                        <div className={styles.reasons}>
                                            {templateKeys.map((key) => (
                                                <Chip key={key} label={sc.labels[key]} selected={activeTemplate === key} removeLabel={sc.remove}
                                                      onSelect={() => setRequestTemplate(key)} onRemove={() => setRequestTemplate(null)} />
                                            ))}
                                        </div>
                                    ) : <p className={styles.suggestHint}>{sc.pick}</p>}
                                </div>
                                <div className={styles.suggestions}>
                                    <span className={styles.suggestLabel}>{sc.issuesLabel}</span>
                                    <div className={styles.reasons}>
                                        {reasonKeys.map((key, index) => (
                                            <Chip key={key} tone="issue" label={t.reasons[index]} selected={requestReasons.includes(key)} removeLabel={sc.remove}
                                                  onSelect={() => setRequestReasons((current) => current.includes(key) ? current : [...current, key])}
                                                  onRemove={() => setRequestReasons((current) => current.filter((entry) => entry !== key))} />
                                        ))}
                                    </div>
                                </div>
                                <textarea rows={3} maxLength={2000} aria-label={t.message} value={messageDraft} onChange={(event) => setMessageDraft(event.target.value)} placeholder={t.messagePlaceholder} />
                            </div>
                            <label className={styles.inlineDate}><span>{t.due}</span><input type="date" value={requestDueDate} onChange={(event) => setRequestDueDate(event.target.value)} /><small>{t.deadlineOptional}</small></label>
                            <section className={styles.merchantPreview}>
                                <strong>{t.preview}</strong>
                                <div><b>{t.fromTeam}</b><p>{messageDraft.trim() || t.previewEmpty}</p></div>
                                <small><em>{t.transmit}</em>{selectedTitles.length ? selectedTitles.join(" · ") : "—"}{requestDueDate ? " · " + date(requestDueDate + "T12:00:00", locale) : ""}</small>
                            </section>
                            {teamMessage && <p className={styles.hint}>{extra.replace}</p>}
                        </div>
                        <footer className={styles.wizardFooter}>
                            <button type="button" className={styles.button} onClick={() => setRequestMode(false)}>{t.cancel}</button>
                            <button type="submit" className={styles.button} data-variant="primary" disabled={workingId === "request" || !requestTypes.length || !messageDraft.trim()}>{workingId === "request" ? t.loading : t.send + " · " + requestTypes.length}</button>
                        </footer>
                    </form>
                )}
            </div>
        </div>
    );
}