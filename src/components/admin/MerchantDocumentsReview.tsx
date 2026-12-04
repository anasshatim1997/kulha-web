"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CalendarClock, CheckCircle2, FileCheck2, FileText, Plus, RotateCcw, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api/client";
import { describeError } from "@/lib/api/errors";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import styles from "./MerchantDocumentsReview.module.css";

type TeamMessage = { message: string; authorFirstName: string; createdAt: string };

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

const copy = {
    fr: {
        title: "Pièces justificatives",
        lead: "Consultez chaque fichier, acceptez-le ou demandez une nouvelle version avec des consignes précises.",
        required: "Obligatoire",
        optional: "Facultatif",
        requested: "En attente du commerçant",
        submitted: "Reçu · à vérifier",
        accepted: "Validé",
        open: "Ouvrir le fichier",
        accept: "Accepter la pièce",
        requestAgain: "Demander une nouvelle version",
        instructions: "Consigne au commerçant",
        due: "Date limite",
        note: "Expliquez ce qui doit être corrigé (obligatoire).",
        save: "Envoyer la demande",
        add: "Demander une autre pièce",
        addTitle: "Nom du justificatif",
        addInstructions: "Consignes et raison de la demande",
        addRequired: "Pièce obligatoire",
        addDue: "Date limite",
        create: "Ajouter à la liste",
        cancel: "Annuler",
        empty: "Aucune pièce n’a été définie.",
        load: "Impossible de charger les justificatifs.",
        error: "L’action n’a pas pu être enregistrée.",
        loading: "Chargement…",
        progress: "{accepted} / {required} pièces obligatoires validées",
        requestMessage: "Dernière demande de l’équipe",
        file: "Fichier transmis",
        teamMessageTitle: "Message partagé au commerçant",
        teamMessageHint: "Ce message apparaîtra dans son espace, au-dessus des informations du commerce.",
        teamMessagePlaceholder: "Écrivez un message pour le commerçant…",
        teamMessageSend: "Publier le message",
        teamMessageSending: "Publication…",
        teamMessageCurrent: "Message actuellement visible",
    },
    en: {
        title: "Supporting documents",
        lead: "Review each submission, accept it or request a replacement with clear instructions.",
        required: "Required",
        optional: "Optional",
        requested: "Waiting for merchant",
        submitted: "Received · needs review",
        accepted: "Accepted",
        open: "Open file",
        accept: "Accept document",
        requestAgain: "Request replacement",
        instructions: "Instructions for the merchant",
        due: "Due date",
        note: "Explain what needs to change (required).",
        save: "Send request",
        add: "Request another document",
        addTitle: "Document name",
        addInstructions: "Instructions and reason for requesting it",
        addRequired: "Required document",
        addDue: "Due date",
        create: "Add to checklist",
        cancel: "Cancel",
        empty: "No documents have been defined.",
        load: "Could not load supporting documents.",
        error: "The action could not be saved.",
        loading: "Loading…",
        progress: "{accepted} / {required} required documents accepted",
        requestMessage: "Latest team request",
        file: "Submitted file",
        teamMessageTitle: "Shared message to the merchant",
        teamMessageHint: "This message appears in the merchant space above the shop details.",
        teamMessagePlaceholder: "Write a message to the merchant…",
        teamMessageSend: "Publish message",
        teamMessageSending: "Publishing…",
        teamMessageCurrent: "Currently visible message",
    },
    ar: {
        title: "الوثائق الداعمة",
        lead: "راجع كل ملف، ثم اقبله أو اطلب نسخة جديدة مع توضيح المطلوب.",
        required: "إلزامي",
        optional: "اختياري",
        requested: "بانتظار صاحب المتجر",
        submitted: "تم الاستلام · بحاجة إلى مراجعة",
        accepted: "مقبول",
        open: "فتح الملف",
        accept: "قبول الوثيقة",
        requestAgain: "طلب نسخة جديدة",
        instructions: "تعليمات لصاحب المتجر",
        due: "آخر موعد",
        note: "اشرح ما يجب تصحيحه (مطلوب).",
        save: "إرسال الطلب",
        add: "طلب وثيقة إضافية",
        addTitle: "اسم الوثيقة",
        addInstructions: "التعليمات وسبب الطلب",
        addRequired: "وثيقة إلزامية",
        addDue: "آخر موعد",
        create: "إضافة إلى القائمة",
        cancel: "إلغاء",
        empty: "لم يتم تحديد أي وثائق.",
        load: "تعذر تحميل الوثائق.",
        error: "تعذر حفظ الإجراء.",
        loading: "جارٍ التحميل…",
        progress: "تم قبول {accepted} من {required} وثائق إلزامية",
        requestMessage: "آخر طلب من الفريق",
        file: "الملف المرسل",
        teamMessageTitle: "رسالة مشتركة لصاحب المتجر",
        teamMessageHint: "ستظهر هذه الرسالة في مساحة صاحب المتجر فوق معلومات المتجر.",
        teamMessagePlaceholder: "اكتب رسالة لصاحب المتجر…",
        teamMessageSend: "نشر الرسالة",
        teamMessageSending: "جارٍ النشر…",
        teamMessageCurrent: "الرسالة المعروضة حالياً",
    },
} as const;

function date(value: string | null, locale: SiteLocale) {
    if (!value) return "";
    return new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : locale === "en" ? "en-MA" : "fr-MA", {
        timeZone: "Africa/Casablanca", day: "numeric", month: "short", year: "numeric",
    }).format(new Date(value));
}

function dateTime(value: string, locale: SiteLocale) {
    return new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : locale === "en" ? "en-MA" : "fr-MA", {
        timeZone: "Africa/Casablanca", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
    }).format(new Date(value));
}

export function MerchantDocumentsReview({
    merchantId,
    locale,
    onRequiredDocumentsReady,
}: {
    merchantId: string;
    locale: SiteLocale;
    onRequiredDocumentsReady?: (ready: boolean) => void;
}) {
    const t = copy[locale];
    const [items, setItems] = useState<Requirement[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [workingId, setWorkingId] = useState<string | null>(null);
    const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
    const [dueDates, setDueDates] = useState<Record<string, string>>({});
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [showCreate, setShowCreate] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [newInstructions, setNewInstructions] = useState("");
    const [newRequired, setNewRequired] = useState(true);
    const [newDueDate, setNewDueDate] = useState("");
    const [teamMessage, setTeamMessage] = useState<TeamMessage | null>(null);
    const [messageDraft, setMessageDraft] = useState("");
    const [messageSending, setMessageSending] = useState(false);

    const refresh = useCallback(async () => {
        setError(null);
        try {
            const [result, currentMessage] = await Promise.all([api.get<Requirement[]>(`/admin/merchants/${merchantId}/documents`), api.get<TeamMessage | undefined>(`/admin/merchants/${merchantId}/document-message`).catch(() => undefined)]);
            setItems(result);
            setTeamMessage(currentMessage ?? null);
            onRequiredDocumentsReady?.(result.filter((item) => item.required).every((item) => item.status === "ACCEPTED"));
        } catch (cause) {
            setError(describeError(cause) || t.load);
        } finally {
            setLoading(false);
        }
    }, [merchantId, onRequiredDocumentsReady, t.load]);

    useEffect(() => {
        setLoading(true);
        void refresh();
    }, [refresh]);

    function toIsoDate(value: string) {
        return value ? new Date(`${value}T23:59:59`).toISOString() : null;
    }

    async function review(item: Requirement, action: "ACCEPT" | "REQUEST_REUPLOAD") {
        const note = draftNotes[item.id]?.trim() ?? "";
        if (action === "REQUEST_REUPLOAD" && !note) {
            setError(t.note);
            setExpandedId(item.id);
            return;
        }
        setWorkingId(item.id);
        setError(null);
        try {
            await api.post(`/admin/merchants/${merchantId}/documents/${item.id}/review`, {
                action,
                note: action === "REQUEST_REUPLOAD" ? note : null,
                dueAt: action === "REQUEST_REUPLOAD" ? toIsoDate(dueDates[item.id] ?? "") : null,
            });
            setExpandedId(null);
            await refresh();
        } catch {
            setError(t.error);
        } finally {
            setWorkingId(null);
        }
    }

    async function createRequest(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!newTitle.trim()) return;
        setWorkingId("new");
        setError(null);
        try {
            await api.post(`/admin/merchants/${merchantId}/documents`, {
                title: newTitle.trim(),
                instructions: newInstructions.trim() || null,
                required: newRequired,
                dueAt: toIsoDate(newDueDate),
            });
            setNewTitle("");
            setNewInstructions("");
            setNewRequired(true);
            setNewDueDate("");
            setShowCreate(false);
            await refresh();
        } catch {
            setError(t.error);
        } finally {
            setWorkingId(null);
        }
    }

    async function publishTeamMessage(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const message = messageDraft.trim();
        if (!message) return;
        setMessageSending(true);
        setError(null);
        try {
            const saved = await api.post<TeamMessage>(`/admin/merchants/${merchantId}/document-message`, { message });
            setTeamMessage(saved);
            setMessageDraft("");
        } catch {
            setError(t.error);
        } finally {
            setMessageSending(false);
        }
    }

    const required = items.filter((item) => item.required);
    const accepted = required.filter((item) => item.status === "ACCEPTED").length;
    const ready = required.every((item) => item.status === "ACCEPTED");

    return (
        <section className={styles.panel} aria-labelledby="admin-documents-title" dir={locale === "ar" ? "rtl" : "ltr"}>
            <header className={styles.header}>
                <div className={styles.heading}>
                    <span className={styles.icon}><ShieldCheck size={19} /></span>
                    <div><h3 id="admin-documents-title">{t.title}</h3><p>{t.lead}</p></div>
                </div>
                <span className={ready ? styles.ready : styles.notReady}>{required.length ? t.progress.replace("{accepted}", String(accepted)).replace("{required}", String(required.length)) : t.empty}</span>
            </header>

            {error && <div className={styles.error} role="alert"><AlertCircle size={16} />{error}</div>}
            <section className={styles.teamMessageEditor} aria-label={t.teamMessageTitle}>
                <div className={styles.teamMessageEditorHead}><strong>{t.teamMessageTitle}</strong><p>{t.teamMessageHint}</p></div>
                {teamMessage && <div className={styles.currentTeamMessage}>
                    <div><strong>{t.teamMessageCurrent}</strong><time dateTime={teamMessage.createdAt}>{dateTime(teamMessage.createdAt, locale)}</time></div>
                    <p>{teamMessage.authorFirstName} · {locale === "ar" ? "فريق KULHA!" : locale === "en" ? "KULHA! team" : "équipe KULHA!"}</p>
                    <blockquote>{teamMessage.message}</blockquote>
                </div>}
                <form className={styles.teamMessageForm} onSubmit={(event) => void publishTeamMessage(event)}>
                    <textarea rows={3} maxLength={2000} value={messageDraft} onChange={(event) => setMessageDraft(event.target.value)} placeholder={t.teamMessagePlaceholder} />
                    <button type="submit" disabled={messageSending || !messageDraft.trim()}>{messageSending ? t.teamMessageSending : t.teamMessageSend}</button>
                </form>
            </section>
            {loading && <p className={styles.loading}>{t.loading}</p>}

            {!loading && (
                <div className={styles.list}>
                    {items.map((item) => {
                        const statusClass = item.status === "ACCEPTED" ? styles.accepted : item.status === "SUBMITTED" ? styles.submitted : styles.requested;
                        const statusLabel = item.status === "ACCEPTED" ? t.accepted : item.status === "SUBMITTED" ? t.submitted : t.requested;
                        return (
                            <article key={item.id} className={styles.document}>
                                <div className={styles.top}>
                                    <span className={styles.documentIcon}>{item.status === "ACCEPTED" ? <FileCheck2 size={18} /> : <FileText size={18} />}</span>
                                    <div className={styles.documentName}>
                                        <div className={styles.nameLine}><strong>{item.title}</strong><span className={item.required ? styles.required : styles.optional}>{item.required ? t.required : t.optional}</span></div>
                                        <small>{item.code} · {item.requestedAt ? date(item.requestedAt, locale) : ""}</small>
                                    </div>
                                    <span className={`${styles.status} ${statusClass}`}>{item.status === "ACCEPTED" && <CheckCircle2 size={13} />}{statusLabel}</span>
                                </div>

                                {item.requestMessage
                                    ? <div className={styles.requestMessage}><strong>{t.requestMessage}</strong><p>{item.requestMessage}</p></div>
                                    : item.instructions && <p className={styles.instructions}>{item.instructions}</p>}
                                {item.dueAt && <p className={styles.due}><CalendarClock size={14} />{t.due}: {date(item.dueAt, locale)}</p>}

                                {item.fileName && (
                                    <div className={styles.file}>
                                        <FileText size={18} />
                                        <span><strong>{item.fileName}</strong><small>{t.file} · {date(item.uploadedAt, locale)}</small></span>
                                        <a href={`/api/bff/admin/merchants/${merchantId}/documents/${item.id}/file`} target="_blank" rel="noreferrer">{t.open}</a>
                                    </div>
                                )}

                                {(item.status === "SUBMITTED" || item.status === "ACCEPTED") && (
                                    <>
                                        <div className={styles.actions}>
                                            {item.status === "SUBMITTED" && <button type="button" className={styles.acceptButton} disabled={workingId === item.id} onClick={() => void review(item, "ACCEPT")}><CheckCircle2 size={15} />{t.accept}</button>}
                                            <button type="button" className={styles.requestButton} disabled={workingId === item.id} onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}><RotateCcw size={15} />{t.requestAgain}</button>
                                        </div>
                                        {expandedId === item.id && (
                                            <div className={styles.requestForm}>
                                                <label><span>{t.instructions}</span><textarea rows={3} maxLength={1000} value={draftNotes[item.id] ?? ""} onChange={(event) => setDraftNotes((current) => ({ ...current, [item.id]: event.target.value }))} placeholder={t.note} /></label>
                                                <label><span>{t.due}</span><input type="date" value={dueDates[item.id] ?? ""} onChange={(event) => setDueDates((current) => ({ ...current, [item.id]: event.target.value }))} /></label>
                                                <button type="button" className={styles.requestButton} disabled={workingId === item.id} onClick={() => void review(item, "REQUEST_REUPLOAD")}>{workingId === item.id ? t.loading : t.save}</button>
                                            </div>
                                        )}
                                    </>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}

            <div className={styles.addBlock}>
                <button type="button" className={styles.addToggle} onClick={() => setShowCreate((value) => !value)}><Plus size={16} />{t.add}</button>
                {showCreate && (
                    <form className={styles.createForm} onSubmit={(event) => void createRequest(event)}>
                        <label><span>{t.addTitle}</span><input required maxLength={120} value={newTitle} onChange={(event) => setNewTitle(event.target.value)} /></label>
                        <label><span>{t.addInstructions}</span><textarea rows={3} maxLength={1000} value={newInstructions} onChange={(event) => setNewInstructions(event.target.value)} /></label>
                        <div className={styles.createBottom}>
                            <label className={styles.requiredToggle}><input type="checkbox" checked={newRequired} onChange={(event) => setNewRequired(event.target.checked)} />{t.addRequired}</label>
                            <label><span>{t.addDue}</span><input type="date" value={newDueDate} onChange={(event) => setNewDueDate(event.target.value)} /></label>
                        </div>
                        <div className={styles.createActions}>
                            <button type="button" className={styles.cancel} onClick={() => setShowCreate(false)}>{t.cancel}</button>
                            <button type="submit" className={styles.acceptButton} disabled={workingId === "new"}>{workingId === "new" ? t.loading : t.create}</button>
                        </div>
                    </form>
                )}
            </div>
        </section>
    );
}
