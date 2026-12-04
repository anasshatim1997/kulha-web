"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CalendarClock, CheckCircle2, FileCheck2, FileText, Plus, RotateCcw, ShieldCheck, X } from "lucide-react";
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
    merchantId, locale, onRequiredDocumentsReady,
}: {
    merchantId: string; locale: SiteLocale; onRequiredDocumentsReady?: (ready: boolean) => void;
}) {
    const t = copy[locale];
    const [items, setItems] = useState<Requirement[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [workingId, setWorkingId] = useState<string | null>(null);
    const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
    const [dueDates, setDueDates] = useState<Record<string, string>>({});
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [requestMode, setRequestMode] = useState(false);
    const [requestTypes, setRequestTypes] = useState<string[]>([]);
    const [requestDueDate, setRequestDueDate] = useState("");
    const [messageDraft, setMessageDraft] = useState("");
    const [teamMessage, setTeamMessage] = useState<TeamMessage | null>(null);

    const refresh = useCallback(async () => {
        setError(null);
        try {
            const [result, currentMessage] = await Promise.all([
                api.get<Requirement[]>("/admin/merchants/" + merchantId + "/documents"),
                api.get<TeamMessage | undefined>("/admin/merchants/" + merchantId + "/document-message").catch(() => undefined),
            ]);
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
        return value ? new Date(value + "T23:59:59").toISOString() : null;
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
            await api.post("/admin/merchants/" + merchantId + "/documents/" + item.id + "/review", {
                action, note: action === "REQUEST_REUPLOAD" ? note : null,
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

    async function submitRequest(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!requestTypes.length) { setError(t.selectOne); return; }
        if (!messageDraft.trim()) { setError(t.messageRequired); return; }
        setWorkingId("request");
        setError(null);
        try {
            for (const code of requestTypes) {
                const preset = presets[locale].find((item) => item.code === code);
                if (!preset) continue;
                await api.post("/admin/merchants/" + merchantId + "/documents", {
                    title: preset.title, instructions: null, required: true, dueAt: toIsoDate(requestDueDate),
                });
            }
            if (messageDraft.trim()) {
                const saved = await api.post<TeamMessage>("/admin/merchants/" + merchantId + "/document-message", {
                    message: messageDraft.trim(),
                });
                setTeamMessage(saved);
            }
            setRequestMode(false);
            setRequestTypes([]);
            setRequestDueDate("");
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
    function openRequest() {
        setError(null);
        setRequestTypes([]);
        setRequestMode(true);
    }

    const required = items.filter((item) => item.required);
    const accepted = required.filter((item) => item.status === "ACCEPTED").length;
    const ready = required.every((item) => item.status === "ACCEPTED");
    const existingForPreset = (preset: RequestPreset) => items.find((item) => {
        const codeMatch = item.code.toUpperCase().includes(preset.code);
        const title = item.title.toLocaleLowerCase(locale);
        const titleMatch = preset.code === "CNIE" ? title.includes("cnie") || title.includes("identité") || title.includes("identity")
            : preset.code === "REGISTRE_COMMERCE" ? title.includes("registre") || title.includes("register")
            : preset.code === "PATENTE" ? title.includes("patente") || title.includes("tax")
            : title.includes("ice");
        return codeMatch || titleMatch;
    });
    const selectedTitles = requestTypes.map((code) => presets[locale].find((item) => item.code === code)?.title).filter(Boolean) as string[];

    return (
        <section className={styles.panel} aria-labelledby="admin-documents-title" dir={locale === "ar" ? "rtl" : "ltr"}>
            <header className={styles.header}>
                <div className={styles.heading}>
                    <span className={styles.icon}><ShieldCheck size={19} /></span>
                    <div><h3 id="admin-documents-title">{t.title}</h3><p>{requestMode ? t.requestHint : t.lead}</p></div>
                </div>
                {!requestMode && <span className={ready ? styles.ready : styles.notReady}>
                    {required.length ? t.progress.replace("{accepted}", String(accepted)).replace("{required}", String(required.length)) : t.empty}
                </span>}
            </header>

            {error && <div className={styles.error} role="alert"><AlertCircle size={16} />{error}</div>}
            {loading && <p className={styles.loading}>{t.loading}</p>}

            {!loading && !requestMode && (
                <>
                    <div className={styles.list}>
                        {items.map((item) => {
                            const statusClass = item.status === "ACCEPTED" ? styles.accepted : item.status === "SUBMITTED" ? styles.submitted : styles.requested;
                            const statusLabel = item.status === "ACCEPTED" ? t.accepted : item.status === "SUBMITTED" ? t.submitted : t.requested;
                            const fileUrl = "/api/bff/admin/merchants/" + merchantId + "/documents/" + item.id + "/file";
                            return (
                                <article key={item.id} className={styles.document}>
                                    <div className={styles.top}>
                                        <span className={styles.documentIcon}>{item.status === "ACCEPTED" ? <FileCheck2 size={18} /> : <FileText size={18} />}</span>
                                        <div className={styles.documentName}>
                                            <div className={styles.nameLine}><strong>{item.title}</strong><span className={item.required ? styles.required : styles.optional}>{item.required ? t.required : t.optional}</span></div>
                                            <small>{item.code} · {item.requestedAt ? date(item.requestedAt, locale) : ""}</small>
                                        </div>
                                        <span className={styles.status + " " + statusClass}>{item.status === "ACCEPTED" && <CheckCircle2 size={13} />}{statusLabel}</span>
                                    </div>
                                    {item.requestMessage ? <div className={styles.requestMessage}><strong>{locale === "fr" ? "Consigne de l’équipe" : locale === "ar" ? "تعليمات الفريق" : "Team instruction"}</strong><p>{item.requestMessage}</p></div>
                                        : item.instructions && <p className={styles.instructions}>{item.instructions}</p>}
                                    {item.dueAt && <p className={styles.due}><CalendarClock size={14} />{t.due}: {date(item.dueAt, locale)}</p>}
                                    {item.fileName ? (
                                        <div className={styles.filePreview}>
                                            <div className={styles.fileMeta}><FileText size={17}/><span><strong>{item.fileName}</strong><small>{t.file}{item.uploadedAt ? " · " + dateTime(item.uploadedAt, locale) : ""}</small></span><a href={fileUrl} target="_blank" rel="noreferrer">{t.open}</a></div>
                                            {item.contentType?.startsWith("image/") && <img src={fileUrl} alt={item.title} loading="lazy"/>}
                                            {item.contentType === "application/pdf" && <iframe src={fileUrl} title={item.title}/>}
                                        </div>
                                    ) : <p className={styles.noFile}>{t.noFile}</p>}
                                    {(item.status === "SUBMITTED" || item.status === "ACCEPTED") && (
                                        <>
                                            <div className={styles.actions}>
                                                {item.status === "SUBMITTED" && <button type="button" className={styles.acceptButton} disabled={workingId === item.id} onClick={() => void review(item, "ACCEPT")}><CheckCircle2 size={15}/>{t.accept}</button>}
                                                <button type="button" className={styles.requestButton} disabled={workingId === item.id} onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}><RotateCcw size={15}/>{t.requestAgain}</button>
                                            </div>
                                            {expandedId === item.id && (
                                                <div className={styles.requestForm}>
                                                    <label><span>{t.instructions}</span><textarea rows={3} maxLength={1000} value={draftNotes[item.id] ?? ""} onChange={(event) => setDraftNotes((current) => ({ ...current, [item.id]: event.target.value }))} placeholder={t.note}/></label>
                                                    <label><span>{t.due}</span><input type="date" value={dueDates[item.id] ?? ""} onChange={(event) => setDueDates((current) => ({ ...current, [item.id]: event.target.value }))}/></label>
                                                    <button type="button" className={styles.requestButton} disabled={workingId === item.id} onClick={() => void review(item, "REQUEST_REUPLOAD")}>{t.requestAgain}</button>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </article>
                            );
                        })}
                        {!items.length && <p className={styles.empty}>{t.empty}</p>}
                    </div>
                    <div className={styles.addBlock}>
                        <button type="button" className={styles.addToggle} onClick={openRequest}><Plus size={16}/>{t.request}</button>
                    </div>
                </>
            )}

            {!loading && requestMode && (
                <form className={styles.requestWizard} onSubmit={(event) => void submitRequest(event)}>
                    <div className={styles.wizardHeading}>
                        <div><span>{locale === "fr" ? "NOUVELLE DEMANDE" : locale === "ar" ? "طلب جديد" : "NEW REQUEST"}</span><h4>{t.requestTitle}</h4></div>
                        <button type="button" className={styles.wizardClose} onClick={() => setRequestMode(false)} aria-label={t.cancel}><X size={17}/></button>
                    </div>
                    <div className={styles.presetGrid}>
                        {presets[locale].map((preset) => {
                            const existing = existingForPreset(preset);
                            const alreadyReceived = Boolean(existing && (existing.fileName || existing.status === "SUBMITTED" || existing.status === "ACCEPTED"));
                            const alreadyListed = Boolean(existing);
                            const selected = requestTypes.includes(preset.code);
                            return <label key={preset.code} className={(selected ? styles.presetSelected : styles.preset) + (alreadyListed ? " " + styles.presetDisabled : "")}>
                                <input type="checkbox" checked={selected || alreadyListed} disabled={alreadyListed || workingId === "request"} onChange={() => toggleRequestType(preset.code)}/>
                                <span>{preset.title}{alreadyListed && <small>{alreadyReceived ? t.alreadyReceived : t.alreadyRequested}</small>}</span>
                            </label>;
                        })}
                    </div>
                    <section className={styles.requestMessageBlock}>
                        <strong>{t.message}</strong>
                        <div className={styles.reasonChips}>
                            {t.reasons.map((reason) => <button type="button" key={reason} className={styles.reasonChip} onClick={() => setMessageDraft((current) => current.trim() ? current + " " + reason + "." : reason + ".")}>{reason}</button>)}
                        </div>
                        <textarea rows={3} maxLength={2000} value={messageDraft} onChange={(event) => setMessageDraft(event.target.value)} placeholder={t.messagePlaceholder}/>
                    </section>
                    <label className={styles.deadlineField}><span>{t.due}</span><input type="date" value={requestDueDate} onChange={(event) => setRequestDueDate(event.target.value)}/><small>{t.deadlineOptional}</small></label>
                    <section className={styles.merchantPreview}>
                        <strong>{t.preview}</strong>
                        <div><span>{t.fromTeam}</span><p>{messageDraft.trim() || t.previewEmpty}</p><small>{t.transmit} · {selectedTitles.length ? selectedTitles.join(" · ") : "—"}{requestDueDate ? " · " + date(requestDueDate + "T12:00:00", locale) : ""}</small></div>
                    </section>
                    {teamMessage && <p className={styles.currentMessageHint}>{locale === "fr" ? "Le message partagé actuellement visible sera remplacé par celui de cette demande." : locale === "ar" ? "سيتم استبدال الرسالة الحالية بالرسالة الجديدة." : "The currently shared message will be replaced by this request message."}</p>}
                    <footer className={styles.wizardFooter}>
                        <button type="button" className={styles.cancel} onClick={() => setRequestMode(false)}>{t.cancel}</button>
                        <button type="submit" className={styles.acceptButton} disabled={workingId === "request" || !requestTypes.length || !messageDraft.trim()}>{workingId === "request" ? t.loading : t.send + " · " + requestTypes.length}</button>
                    </footer>
                </form>
            )}
        </section>
    );
}
