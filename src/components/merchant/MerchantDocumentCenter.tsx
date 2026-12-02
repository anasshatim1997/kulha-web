"use client";

import { useCallback, useEffect, useState } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import styles from "./MerchantDocumentCenter.module.css";

type RequestItem = { id: string; documentType: string; description: string; dueAt: string | null; status: string; createdAt: string };

const labels = {
  fr: {
    eyebrow: "ESPACE PROFESSIONNEL",
    title: "Documents à transmettre",
    lead: "Retrouvez ici les pièces demandées par l’équipe KULHA. Sélectionnez le fichier correspondant à chaque demande pour le transmettre en toute sécurité.",
    emptyTitle: "Aucun document demandé",
    emptyBody: "Lorsqu’une pièce sera nécessaire, elle apparaîtra ici avec les consignes de l’équipe.",
    status: "Statut",
    due: "Échéance",
    submit: "Envoyer le document",
    uploading: "Envoi en cours…",
    success: "Document transmis. L’équipe KULHA peut maintenant le vérifier.",
    error: "Échec du téléversement. Réessayez.",
    tooLarge: "Le fichier ne doit pas dépasser 10 Mo.",
    invalidType: "Choisissez un fichier JPG, PNG ou PDF.",
    loadError: "Impossible de charger les demandes de documents.",
    choose: "Choisir un fichier",
    change: "Changer",
    remove: "Retirer",
    formats: "JPG, PNG ou PDF · 10 Mo maximum",
    noFile: "Aucun fichier sélectionné",
    requested: "À transmettre",
    reupload: "Nouvel envoi demandé",
    submitted: "Reçu · en vérification",
    verified: "Document validé",
    rejected: "Demande clôturée",
    requestDate: "Demandé le",
    fileReady: "Prêt à être envoyé",
    expand: "Afficher les détails et envoyer",
    collapse: "Masquer les détails",
    actionRequired: "Action requise",
    documents: "documents",
    progress: "pièces obligatoires reçues"
  },
  en: {
    eyebrow: "MERCHANT WORKSPACE",
    title: "Documents to submit",
    lead: "All documents requested by the KULHA team appear here. Choose the matching file for each request and submit it securely.",
    emptyTitle: "No documents requested",
    emptyBody: "When a document is needed, it will appear here with the team's instructions.",
    status: "Status",
    due: "Due",
    submit: "Submit document",
    uploading: "Uploading…",
    success: "Document submitted. The KULHA team can now review it.",
    error: "Upload failed. Please try again.",
    tooLarge: "The file must be 10 MB or smaller.",
    invalidType: "Choose a JPG, PNG or PDF file.",
    loadError: "Unable to load document requests.",
    choose: "Choose a file",
    change: "Change",
    remove: "Remove",
    formats: "JPG, PNG or PDF · 10 MB maximum",
    noFile: "No file selected",
    requested: "Requested",
    reupload: "New upload requested",
    submitted: "Received · under review",
    verified: "Document verified",
    rejected: "Request closed",
    requestDate: "Request received",
    fileReady: "Ready to submit",
    expand: "Show details and upload",
    collapse: "Hide details",
    actionRequired: "Action required",
    documents: "documents",
    progress: "required documents received"
  },
  ar: {
    eyebrow: "مساحة التاجر",
    title: "الوثائق المطلوب إرسالها",
    lead: "تظهر هنا جميع الوثائق التي طلبها فريق كُلحا. اختر الملف المناسب لكل طلب وأرسله بأمان.",
    emptyTitle: "لا توجد وثائق مطلوبة",
    emptyBody: "عند الحاجة إلى وثيقة، ستظهر هنا مع تعليمات الفريق.",
    status: "الحالة",
    due: "آخر أجل",
    submit: "إرسال الوثيقة",
    uploading: "جارٍ التحميل…",
    success: "تم إرسال الوثيقة. يمكن لفريق كُلحا مراجعتها الآن.",
    error: "فشل التحميل. حاول مرة أخرى.",
    tooLarge: "يجب ألا يتجاوز حجم الملف 10 ميغابايت.",
    invalidType: "اختر ملف JPG أو PNG أو PDF.",
    loadError: "تعذر تحميل طلبات الوثائق.",
    choose: "اختيار ملف",
    change: "تغيير",
    remove: "إزالة",
    formats: "JPG أو PNG أو PDF · 10 ميغابايت كحد أقصى",
    noFile: "لم يتم اختيار ملف",
    requested: "مطلوبة",
    reupload: "مطلوب إعادة الإرسال",
    submitted: "تم الاستلام · قيد المراجعة",
    verified: "تم التحقق من الوثيقة",
    rejected: "تم إغلاق الطلب",
    requestDate: "تاريخ استلام الطلب",
    fileReady: "جاهز للإرسال",
    expand: "عرض التفاصيل والإرسال",
    collapse: "إخفاء التفاصيل",
    actionRequired: "إجراء مطلوب",
    documents: "وثائق",
    progress: "من الوثائق الإلزامية تم استلامها"
  }
} as const;

function documentLabel(type: string, locale: SiteLocale) {
  const names: Record<string, Record<SiteLocale, string>> = {
    CNIE: { fr: "Carte nationale d’identité (CNIE)", en: "National identity card (CNIE)", ar: "البطاقة الوطنية للتعريف (CNIE)" },
    RC: { fr: "Registre de commerce (RC)", en: "Commercial register (RC)", ar: "السجل التجاري (RC)" },
    ICE: { fr: "Identifiant commun de l’entreprise (ICE)", en: "Company identifier (ICE)", ar: "المعرف الموحد للمقاولة (ICE)" },
    PATENT: { fr: "Taxe professionnelle / patente", en: "Professional tax registration", ar: "الضريبة المهنية" },
    OTHER: { fr: "Autre document", en: "Other document", ar: "وثيقة أخرى" }
  };
  return names[type]?.[locale] ?? type;
}

type MerchantDocumentLabels = (typeof labels)[SiteLocale];

function statusLabel(status: string, t: MerchantDocumentLabels) {
  const names: Record<string, string> = {
    REQUESTED: t.requested,
    REUPLOAD_REQUIRED: t.reupload,
    SUBMITTED: t.submitted,
    VERIFIED: t.verified,
    REJECTED: t.rejected
  };
  return names[status] ?? status.replaceAll("_", " ");
}

function dateLabel(value: string, locale: SiteLocale) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : locale === "en" ? "en-MA" : "fr-MA", {
    dateStyle: "medium",
    timeZone: "Africa/Casablanca"
  }).format(new Date(value));
}

export default function MerchantDocumentCenter({ locale, compact = false }: { locale: SiteLocale; compact?: boolean }) {
  const t = labels[locale];
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [expandedRequest, setExpandedRequest] = useState<string | null>(null);
  const requiredRequests = requests.filter(item => item.documentType !== "PATENT");
  const receivedRequests = requiredRequests.filter(item => ["SUBMITTED", "VERIFIED"].includes(item.status));
  const pendingRequests = requiredRequests.filter(item => ["REQUESTED", "REUPLOAD_REQUIRED"].includes(item.status));
  const progress = requiredRequests.length ? Math.round(receivedRequests.length / requiredRequests.length * 100) : 0;

  const load = useCallback(async () => {
    const response = await fetch("/api/bff/merchants/me/document-requests", { cache: "no-store" });
    if (!response.ok) throw new Error(t.loadError);
    const payload = await response.json();
    setRequests(Array.isArray(payload) ? payload : []);
  }, [t.loadError]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => load()).catch(cause => {
      if (active) setError(cause instanceof Error ? cause.message : t.loadError);
    });
    return () => { active = false; };
  }, [load, t.loadError]);

  function chooseFile(id: string, file: File | null, input: HTMLInputElement | null) {
    setError("");
    if (file && !["image/jpeg", "image/png", "application/pdf"].includes(file.type)) {
      setError(t.invalidType);
      if (input) input.value = "";
      setFiles(current => ({ ...current, [id]: null }));
      return;
    }
    if (file && file.size > 10 * 1024 * 1024) {
      setError(t.tooLarge);
      if (input) input.value = "";
      setFiles(current => ({ ...current, [id]: null }));
      return;
    }
    setFiles(current => ({ ...current, [id]: file }));
  }

  async function submit(id: string) {
    const file = files[id];
    if (!file) return;
    setBusy(id);
    setError("");
    setSuccess("");
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/bff/merchants/me/document-requests/" + id + "/documents", { method: "POST", body });
      if (!response.ok) throw new Error(t.error);
      setSuccess(t.success);
      setFiles(current => ({ ...current, [id]: null }));
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t.error);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className={`${styles.page} ${compact ? styles.compact : ""}`} dir={locale === "ar" ? "rtl" : "ltr"} aria-labelledby="merchant-documents-title">
      <header className={styles.header}>
        {!compact && <div className={styles.headerIcon} aria-hidden="true">
          <svg viewBox="0 0 32 32" width="27" height="27" fill="none">
            <path d="M9 4.5h9l6 6V27H9z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
            <path d="M18 4.5v6h6M13 17h7M13 21h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
          </svg>
        </div>}
        <div className={styles.headerContent}>
          {!compact && <span className={styles.eyebrow}>{t.eyebrow}</span>}
          {compact && requests.length > 0 && <span className={styles.actionBadge}>{t.actionRequired} · {pendingRequests.length} {t.documents}</span>}
          <h2 id="merchant-documents-title">{t.title}</h2>
          <p>{t.lead}</p>
          {compact && requiredRequests.length > 0 && <div className={styles.progressBlock}>
            <div className={styles.progressLabel}><strong>{receivedRequests.length} {locale === "ar" ? "من" : locale === "en" ? "of" : "sur"} {requiredRequests.length}</strong> {t.progress}</div>
            <div className={styles.progressTrack} role="progressbar" aria-label={t.progress} aria-valuemin={0} aria-valuemax={requiredRequests.length} aria-valuenow={receivedRequests.length}>
              <span style={{ width: progress + "%" }} />
            </div>
          </div>}
        </div>
      </header>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {success && <p role="status" className={styles.success}>{success}</p>}
      {requests.length === 0 ? (
        <div className={styles.empty}>
          <span aria-hidden="true">✓</span>
          <h3>{t.emptyTitle}</h3>
          <p>{t.emptyBody}</p>
        </div>
      ) : (
        <div className={styles.list}>
          {requests.map((item, index) => {
            const canUpload = ["REQUESTED", "REUPLOAD_REQUIRED"].includes(item.status);
            const file = files[item.id];
            return (
              <article className={`${styles.request} ${expandedRequest === item.id ? styles.requestExpanded : ""}`} key={item.id}>
                <button
                  type="button"
                  className={styles.requestToggle}
                  aria-expanded={expandedRequest === item.id}
                  aria-controls={`document-request-${item.id}`}
                  aria-label={`${documentLabel(item.documentType, locale)} — ${expandedRequest === item.id ? t.collapse : t.expand}`}
                  onClick={() => setExpandedRequest(current => current === item.id ? null : item.id)}
                >
                  <span className={styles.requestTop}>
                    <span className={styles.requestIndex}>{String(index + 1).padStart(2, "0")}</span>
                    <span className={styles.requestTitle}>
                      <strong>{documentLabel(item.documentType, locale)}</strong>
                      <span>{t.requestDate} · {dateLabel(item.createdAt, locale)}</span>
                    </span>
                    <span className={styles.status} data-status={item.status}>{statusLabel(item.status, t)}</span>
                    <span className={styles.chevron} aria-hidden="true"><svg viewBox="0 0 20 20" width="20" height="20" fill="none"><path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
                  </span>
                </button>
                <div className={styles.expansion} id={`document-request-${item.id}`} aria-hidden={expandedRequest !== item.id} inert={expandedRequest !== item.id}>
                  <div className={styles.expansionInner}>
                <div className={styles.instructions}>
                  <span>{locale === "ar" ? "تعليمات الفريق" : locale === "en" ? "Team instruction" : "Consigne de l’équipe"}</span>
                  <p>{item.description}</p>
                </div>
                {item.dueAt && <p className={styles.due}>{t.due} · {dateLabel(item.dueAt, locale)}</p>}
                {canUpload ? (
                  <div className={styles.uploadRow}>
                    <div className={styles.uploadControls}>
                      <label
                        className={styles.uploadBox}
                        data-dragging={dragging === item.id}
                        onDragEnter={event => { event.preventDefault(); setDragging(item.id); }}
                        onDragOver={event => event.preventDefault()}
                        onDragLeave={event => {
                          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(null);
                        }}
                        onDrop={event => {
                          event.preventDefault();
                          setDragging(null);
                          chooseFile(item.id, event.dataTransfer.files?.[0] ?? null, null);
                        }}
                      >
                        <span className={styles.uploadIcon} aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"/></svg></span>
                        <span className={styles.uploadCopy}>
                          <strong>{file ? file.name : locale === "ar" ? "اسحب الملف إلى هنا أو اختره" : locale === "en" ? "Drop your file here or choose one" : "Glissez votre fichier ici ou choisissez-le"}</strong>
                          <small>{file ? (file.size / (1024 * 1024)).toFixed(1) + " MB · " + t.fileReady : t.formats}</small>
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,application/pdf"
                          aria-label={documentLabel(item.documentType, locale)}
                          onChange={event => chooseFile(item.id, event.target.files?.[0] ?? null, event.currentTarget)}
                        />
                      </label>
                      {file && <button type="button" className={styles.remove} onClick={() => setFiles(current => ({ ...current, [item.id]: null }))}>{t.remove}</button>}
                      <div className={styles.uploadActions}>
                        <button type="button" className={styles.submit} disabled={!file || busy === item.id} onClick={() => submit(item.id)}>
                          {busy === item.id ? t.uploading : t.submit}
                        </button>
                        {!file && <span>{locale === "ar" ? "اختر ملفاً للمتابعة." : locale === "en" ? "Choose a file to continue." : "Choisissez un fichier pour continuer."}</span>}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className={styles.closedState}>{statusLabel(item.status, t)}</p>
                )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
