"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { AlertCircle, Camera, CheckCircle2, Clock3, FileCheck2, FileText, RefreshCw, ShieldCheck, UploadCloud } from "lucide-react";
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

const copy = {
    fr: {
        eyebrow: "VOTRE DOSSIER",
        title: "Documents à transmettre",
        lead: "Ajoutez les justificatifs demandés. L’équipe KULHA! les vérifiera avant de valider votre commerce.",
        count: "{sent} sur {total} reçus",
        required: "Obligatoire",
        optional: "Facultatif",
        requested: "À transmettre",
        submitted: "Reçu · en vérification",
        accepted: "Validé",
        choose: "Choisir un fichier",
        camera: "Prendre une photo",
        replace: "Remplacer le fichier",
        remove: "Retirer",
        drag: "Déposez votre fichier ici",
        formats: "JPG, PNG ou PDF · 10 Mo maximum",
        size: "Mo",
        saved: "Votre progression est enregistrée automatiquement.",
        waiting: "L’équipe KULHA! vérifie vos pièces et vous prévient par e-mail dès que le statut change.",
        request: "Message de l’équipe KULHA!",
        due: "À transmettre avant le",
        sent: "Envoyé le",
        error: "Impossible de charger vos documents.",
        uploadError: "Le fichier n’a pas pu être envoyé.",
        tooLarge: "Le fichier dépasse 10 Mo.",
        invalid: "Choisissez un fichier PDF, JPG ou PNG.",
        uploading: "Envoi du document…",
        retry: "Réessayer",
        progress: "Documents obligatoires validés",
        complete: "Merci, tout est envoyé",
        completeLead: "L’équipe KULHA! vérifie vos pièces. Vous recevrez un e-mail dès que leur statut change.",
        acceptedNote: "Ce document a été vérifié par l’équipe.",
        requestedAgain: "Une nouvelle version est demandée.",
    },
    en: {
        eyebrow: "YOUR APPLICATION",
        title: "Documents to submit",
        lead: "Add the requested supporting documents. The KULHA! team will review them before approving your shop.",
        count: "{sent} of {total} received",
        required: "Required",
        optional: "Optional",
        requested: "To submit",
        submitted: "Received · under review",
        accepted: "Accepted",
        choose: "Choose a file",
        camera: "Take a photo",
        replace: "Replace file",
        remove: "Remove",
        drag: "Drop your file here",
        formats: "JPG, PNG or PDF · 10 MB maximum",
        size: "MB",
        saved: "Your progress is saved automatically.",
        waiting: "The KULHA! team is reviewing your documents. We will email you when a status changes.",
        request: "Message from the KULHA! team",
        due: "Please submit by",
        sent: "Submitted",
        error: "Could not load your documents.",
        uploadError: "The file could not be uploaded.",
        tooLarge: "The file exceeds 10 MB.",
        invalid: "Choose a PDF, JPG or PNG file.",
        uploading: "Uploading document…",
        retry: "Try again",
        progress: "Required documents accepted",
        complete: "Thank you, everything has been submitted",
        completeLead: "The KULHA! team is reviewing your documents. We will email you when their status changes.",
        acceptedNote: "This document has been reviewed by the team.",
        requestedAgain: "A replacement has been requested.",
    },
    ar: {
        eyebrow: "ملف طلبك",
        title: "الوثائق المطلوب إرسالها",
        lead: "أضف الوثائق المطلوبة. سيراجعها فريق KULHA! قبل اعتماد متجرك.",
        count: "تم استلام {sent} من أصل {total}",
        required: "إلزامي",
        optional: "اختياري",
        requested: "بانتظار الإرسال",
        submitted: "تم الاستلام · قيد المراجعة",
        accepted: "تم القبول",
        choose: "اختر ملفاً",
        camera: "التقط صورة",
        replace: "استبدال الملف",
        remove: "إزالة",
        drag: "أفلت الملف هنا",
        formats: "JPG أو PNG أو PDF · 10 ميغابايت كحد أقصى",
        size: "ميغابايت",
        saved: "يتم حفظ تقدمك تلقائياً.",
        waiting: "يراجع فريق KULHA! وثائقك وسنرسل إليك بريداً إلكترونياً عند تغيير الحالة.",
        request: "رسالة من فريق KULHA!",
        due: "يرجى الإرسال قبل",
        sent: "تاريخ الإرسال",
        error: "تعذر تحميل الوثائق.",
        uploadError: "تعذر رفع الملف.",
        tooLarge: "حجم الملف يتجاوز 10 ميغابايت.",
        invalid: "اختر ملف PDF أو JPG أو PNG.",
        uploading: "جارٍ رفع الوثيقة…",
        retry: "إعادة المحاولة",
        progress: "الوثائق الإلزامية المقبولة",
        complete: "شكراً، تم إرسال جميع الوثائق",
        completeLead: "يراجع فريق KULHA! وثائقك وسنرسل إليك بريداً إلكترونياً عند تغيير حالتها.",
        acceptedNote: "تم التحقق من هذه الوثيقة من قبل الفريق.",
        requestedAgain: "طُلب إرسال نسخة جديدة.",
    },
} as const;

function formatDate(value: string | null, locale: SiteLocale) {
    if (!value) return "";
    return new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : locale === "en" ? "en-MA" : "fr-MA", {
        timeZone: "Africa/Casablanca", day: "numeric", month: "short", year: "numeric",
    }).format(new Date(value));
}

function formatSize(bytes: number | null, unit: string) {
    if (!bytes) return "";
    return `${(bytes / (1024 * 1024)).toFixed(1)} ${unit}`;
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

export function MerchantDocumentCenter({ locale }: { locale: SiteLocale }) {
    const t = copy[locale];
    const [documents, setDocuments] = useState<Requirement[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [uploadingId, setUploadingId] = useState<string | null>(null);
    const [uploadError, setUploadError] = useState<{ id: string; message: string } | null>(null);
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const cameraInput = useRef<HTMLInputElement | null>(null);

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

    const required = documents.filter((item) => item.required);
    const received = required.filter((item) => item.status !== "REQUESTED").length;
    const accepted = required.filter((item) => item.status === "ACCEPTED").length;
    const percent = required.length ? Math.round((accepted / required.length) * 100) : 0;

    return (
        <section className={styles.panel} aria-labelledby="merchant-documents-title" dir={locale === "ar" ? "rtl" : "ltr"}>
            <div className={styles.header}>
                <div>
                    <span className={styles.eyebrow}>{t.eyebrow}</span>
                    <h2 id="merchant-documents-title">{t.title}</h2>
                    <p>{t.lead}</p>
                </div>
                {!loading && !loadError && <span className={styles.count}>{t.count.replace("{sent}", String(received)).replace("{total}", String(required.length))}</span>}
            </div>

            {!loading && !loadError && required.length > 0 && (
                <div className={styles.progressBlock}>
                    <div className={styles.progressLabels}><span>{t.progress}</span><strong>{accepted}/{required.length}</strong></div>
                    <div className={styles.progressTrack}><span style={{ width: `${percent}%` }} /></div>
                </div>
            )}

            {!loading && !loadError && required.length > 0 && received === required.length && (
                <div className={styles.completeNotice}>
                    <CheckCircle2 size={19} />
                    <div><strong>{t.complete}</strong><p>{t.completeLead}</p></div>
                </div>
            )}

            {loading && <div className={styles.loading} aria-busy="true"><span /><span /><span /></div>}
            {loadError && <div className={styles.errorState} role="alert"><AlertCircle size={18} />{loadError}<button type="button" onClick={() => { setLoading(true); void refresh(); }}>{t.retry}</button></div>}

            {!loading && !loadError && (
                <div className={styles.list}>
                    {documents.map((document) => {
                        const isUploading = uploadingId === document.id;
                        const statusClass = document.status === "ACCEPTED" ? styles.accepted : document.status === "SUBMITTED" ? styles.submitted : styles.requested;
                        const statusText = document.status === "ACCEPTED" ? t.accepted : document.status === "SUBMITTED" ? t.submitted : t.requested;
                        const inputId = `merchant-document-${document.id}`;
                        return (
                            <article key={document.id} className={styles.document}>
                                <div className={styles.documentTop}>
                                    <span className={styles.documentIcon}>{document.status === "ACCEPTED" ? <FileCheck2 size={20} /> : <FileText size={20} />}</span>
                                    <div className={styles.documentTitle}>
                                        <div className={styles.titleLine}>
                                            <h3>{document.title}</h3>
                                            <span className={document.required ? styles.required : styles.optional}>{document.required ? t.required : t.optional}</span>
                                        </div>
                                        <span className={styles.code}>{document.code}</span>
                                    </div>
                                    <span className={`${styles.status} ${statusClass}`}>{document.status === "ACCEPTED" && <CheckCircle2 size={14} />}{statusText}</span>
                                </div>

                                {(document.requestMessage || document.instructions) && (
                                    <div className={document.requestMessage ? styles.requestMessage : styles.instructions}>
                                        {document.requestMessage && <strong>{t.request}</strong>}
                                        <p>{document.requestMessage || document.instructions}</p>
                                    </div>
                                )}
                                {document.dueAt && <p className={styles.due}><Clock3 size={14} />{t.due} {formatDate(document.dueAt, locale)}</p>}

                                {document.fileName && (
                                    <div className={styles.fileRow}>
                                        <span className={styles.fileBadge}>{document.contentType === "image/png" ? "PNG" : document.contentType === "image/jpeg" ? "JPG" : "PDF"}</span>
                                        <div className={styles.fileInfo}>
                                            <strong>{document.fileName}</strong>
                                            <small>{formatSize(document.fileSize, t.size)}{document.uploadedAt ? ` · ${t.sent} ${formatDate(document.uploadedAt, locale)}` : ""}</small>
                                        </div>
                                        {document.status === "ACCEPTED" && <ShieldCheck size={18} className={styles.fileAccepted} />}
                                    </div>
                                )}

                                {document.status === "ACCEPTED" ? (
                                    <p className={styles.acceptedNote}><CheckCircle2 size={15} />{t.acceptedNote}</p>
                                ) : (
                                    <div
                                        className={`${styles.dropzone} ${draggingId === document.id ? styles.dragging : ""}`}
                                        onDragOver={(event) => { event.preventDefault(); setDraggingId(document.id); }}
                                        onDragLeave={() => setDraggingId(null)}
                                        onDrop={(event) => { event.preventDefault(); setDraggingId(null); void upload(document, event.dataTransfer.files[0]); }}
                                    >
                                        <UploadCloud size={22} />
                                        <strong>{isUploading ? t.uploading : t.drag}</strong>
                                        <span>{t.formats}</span>
                                        <div className={styles.uploadActions}>
                                            <label className={styles.primaryButton} htmlFor={inputId}>{document.fileName ? t.replace : t.choose}</label>
                                            <input id={inputId} className={styles.fileInput} type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={(event) => onInputChange(document, event)} disabled={isUploading} />
                                            {document.code === "CNIE" && (
                                                <>
                                                    <button type="button" className={styles.secondaryButton} onClick={() => cameraInput.current?.click()} disabled={isUploading}><Camera size={16} />{t.camera}</button>
                                                    <input ref={cameraInput} className={styles.fileInput} type="file" accept="image/*" capture="environment" onChange={(event) => onInputChange(document, event)} disabled={isUploading} />
                                                </>
                                            )}
                                        </div>
                                    </div>
                                )}
                                {uploadError?.id === document.id && <p className={styles.uploadError} role="alert"><AlertCircle size={15} />{uploadError.message}</p>}
                            </article>
                        );
                    })}
                </div>
            )}

            {!loading && !loadError && <footer className={styles.footer}>
                <span><RefreshCw size={15} />{t.saved}</span>
                <p>{t.waiting}</p>
            </footer>}
        </section>
    );
}
