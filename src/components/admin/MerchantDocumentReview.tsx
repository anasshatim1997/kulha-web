"use client";

import { useCallback, useEffect, useState } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import styles from "./MerchantDocumentReview.module.css";

type DocumentItem = {
  id: string;
  requestId: string;
  originalFilename: string;
  contentType: string;
  sizeBytes: number;
  status: string;
  ocrStatus: string;
  ocrPayload: unknown;
  createdAt: string;
};

const labels = {
  fr: {
    eyebrow: "CONFORMITÉ DU COMMERCE",
    title: "Vérification des documents",
    intro: "Demandez les pièces nécessaires, puis examinez les documents transmis par ce commerce.",
    requestTitle: "Nouvelle demande",
    requestIntro: "Le commerçant recevra cette demande dans son espace professionnel.",
    type: "Document demandé",
    description: "Instructions pour le commerçant",
    request: "Envoyer la demande",
    sending: "Envoi en cours…",
    refresh: "Actualiser",
    documentsTitle: "Documents transmis",
    emptyTitle: "Aucun document transmis",
    emptyBody: "Les documents envoyés par le commerçant apparaîtront ici.",
    download: "Télécharger l’original",
    ocr: "Consulter l’extraction OCR",
    reason: "Note de vérification",
    reasonHint: "Indiquez le motif en cas de refus ou les précisions utiles.",
    verify: "Valider le document",
    reject: "Refuser",
    reupload: "Demander un nouvel envoi",
    loading: "Chargement du dossier…",
    loadError: "Impossible de charger le dossier.",
    requestError: "Impossible d’envoyer la demande.",
    reviewError: "Impossible d’enregistrer la décision.",
    types: ["Carte nationale d’identité (CNIE)", "Registre de commerce (RC)", "Identifiant commun de l’entreprise (ICE)", "Patente / taxe professionnelle", "Autre document"],
    typeValues: ["CNIE", "RC", "ICE", "PATENT", "OTHER"],
    file: "Fichier",
    size: "Taille",
    received: "Reçu le",
    ocrStatus: "État OCR",
    noOcr: "Aucune donnée OCR disponible",
    required: "Champ obligatoire",
    reasonRequired: "Ajoutez un motif avant de refuser ou de demander un nouvel envoi."
  },
  en: {
    eyebrow: "BUSINESS COMPLIANCE",
    title: "Document verification",
    intro: "Request the required records, then review the documents submitted by this business.",
    requestTitle: "New document request",
    requestIntro: "The shop owner will receive this request in their business workspace.",
    type: "Requested document",
    description: "Instructions for the shop owner",
    request: "Send request",
    sending: "Sending…",
    refresh: "Refresh",
    documentsTitle: "Submitted documents",
    emptyTitle: "No documents submitted",
    emptyBody: "Documents uploaded by the shop owner will appear here.",
    download: "Download original",
    ocr: "View OCR extraction",
    reason: "Review note",
    reasonHint: "Add a reason when rejecting or any useful review detail.",
    verify: "Verify document",
    reject: "Reject",
    reupload: "Request a new upload",
    loading: "Loading dossier…",
    loadError: "Unable to load the dossier.",
    requestError: "Unable to send the request.",
    reviewError: "Unable to save the decision.",
    types: ["National identity card (CNIE)", "Commercial register (RC)", "Company identifier (ICE)", "Professional tax registration", "Other document"],
    typeValues: ["CNIE", "RC", "ICE", "PATENT", "OTHER"],
    file: "File",
    size: "Size",
    received: "Received",
    ocrStatus: "OCR status",
    noOcr: "No OCR data available",
    required: "Required field",
    reasonRequired: "Add a reason before rejecting or requesting a new upload."
  },
  ar: {
    eyebrow: "الامتثال التجاري",
    title: "التحقق من الوثائق",
    intro: "اطلب الوثائق اللازمة ثم راجع الملفات التي يرسلها هذا المتجر.",
    requestTitle: "طلب وثيقة جديدة",
    requestIntro: "سيظهر الطلب لصاحب المتجر في مساحة العمل الخاصة به.",
    type: "الوثيقة المطلوبة",
    description: "تعليمات لصاحب المتجر",
    request: "إرسال الطلب",
    sending: "جارٍ الإرسال…",
    refresh: "تحديث",
    documentsTitle: "الوثائق المرسلة",
    emptyTitle: "لم يتم إرسال وثائق بعد",
    emptyBody: "ستظهر هنا الوثائق التي يرفعها صاحب المتجر.",
    download: "تنزيل النسخة الأصلية",
    ocr: "عرض بيانات OCR",
    reason: "ملاحظة المراجعة",
    reasonHint: "أضف سبب الرفض أو أي تفاصيل مفيدة للمراجعة.",
    verify: "تأكيد الوثيقة",
    reject: "رفض",
    reupload: "طلب إعادة الإرسال",
    loading: "جارٍ تحميل الملف…",
    loadError: "تعذر تحميل الملف.",
    requestError: "تعذر إرسال الطلب.",
    reviewError: "تعذر حفظ القرار.",
    types: ["البطاقة الوطنية للتعريف (CNIE)", "السجل التجاري (RC)", "المعرف الموحد للمقاولة (ICE)", "الضريبة المهنية", "وثيقة أخرى"],
    typeValues: ["CNIE", "RC", "ICE", "PATENT", "OTHER"],
    file: "الملف",
    size: "الحجم",
    received: "تاريخ الاستلام",
    ocrStatus: "حالة OCR",
    noOcr: "لا تتوفر بيانات OCR",
    required: "حقل إلزامي",
    reasonRequired: "أضف سبباً قبل الرفض أو طلب إعادة الإرسال."
  }
} as const;

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.ceil(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string, locale: SiteLocale) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : locale === "en" ? "en-MA" : "fr-MA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Casablanca"
  }).format(new Date(value));
}

export default function MerchantDocumentReview({ merchantId, locale }: { merchantId: string; locale: SiteLocale }) {
  const t = labels[locale];
  const [items, setItems] = useState<DocumentItem[]>([]);
  const [type, setType] = useState<string>("CNIE");
  const [description, setDescription] = useState(() => locale === "fr"
    ? "Merci de transmettre une copie lisible de votre carte nationale d’identité (CNIE)."
    : locale === "ar"
      ? "يرجى إرسال نسخة واضحة من البطاقة الوطنية للتعريف (CNIE)."
      : "Please upload a clear copy of your national identity card (CNIE).");
  const [reason, setReason] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/bff/admin/merchants/" + merchantId + "/documents", { cache: "no-store" });
    if (!response.ok) throw new Error(t.loadError);
    const payload: unknown = await response.json();
    const documents = Array.isArray(payload)
      ? payload
      : payload && typeof payload === "object" && "items" in payload && Array.isArray(payload.items)
        ? payload.items
        : [];
    setItems(documents as DocumentItem[]);
  }, [merchantId, t.loadError]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => refresh()).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : t.loadError);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [refresh, t.loadError]);

  async function requestDocument() {
    setBusy("request");
    setError("");
    try {
      const response = await fetch("/api/bff/admin/merchants/" + merchantId + "/document-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentType: type, description })
      });
      if (!response.ok) throw new Error(t.requestError);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t.requestError);
    } finally {
      setBusy("");
    }
  }

  async function review(id: string, decision: string) {
    if (decision !== "VERIFIED" && !reason[id]?.trim()) {
      setError(t.reasonRequired);
      return;
    }
    setBusy(id);
    setError("");
    try {
      const response = await fetch("/api/bff/admin/documents/" + id + "/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, reason: reason[id]?.trim() || null })
      });
      if (!response.ok) throw new Error(t.reviewError);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t.reviewError);
    } finally {
      setBusy("");
    }
  }

  return (
    <section className={styles.panel} dir={locale === "ar" ? "rtl" : "ltr"} data-testid="merchant-document-review">
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{t.eyebrow}</span>
          <h2>{t.title}</h2>
          <p>{t.intro}</p>
        </div>
        <button type="button" className={styles.refresh} onClick={() => refresh().catch(cause => setError(cause instanceof Error ? cause.message : t.loadError))}>
          <span aria-hidden="true">↻</span>{t.refresh}
        </button>
      </header>

      {error && <p role="alert" className={styles.error}>{error}</p>}

      <section className={styles.requestCard} aria-labelledby="document-request-title">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionNumber}>01</span>
          <div>
            <h3 id="document-request-title">{t.requestTitle}</h3>
            <p>{t.requestIntro}</p>
          </div>
        </div>
        <div className={styles.requestFields}>
          <label className={styles.field}>
            <span>{t.type}</span>
            <select value={type} onChange={event => setType(event.target.value)}>
              {t.typeValues.map((value, index) => <option key={value} value={value}>{t.types[index]}</option>)}
            </select>
          </label>
          <label className={styles.field}>
            <span>{t.description}</span>
            <textarea rows={3} value={description} onChange={event => setDescription(event.target.value)} maxLength={2000} />
          </label>
        </div>
        <div className={styles.requestFooter}>
          <span>{description.length}/2000</span>
          <button type="button" className={styles.primary} onClick={requestDocument} disabled={busy === "request" || !type.trim() || !description.trim()}>
            {busy === "request" ? t.sending : t.request}
          </button>
        </div>
      </section>

      <section className={styles.documentsSection} aria-labelledby="submitted-documents-title">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionNumber}>02</span>
          <div>
            <h3 id="submitted-documents-title">{t.documentsTitle}</h3>
          </div>
        </div>
        {loading ? (
          <p className={styles.empty}>{t.loading}</p>
        ) : items.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyMark} aria-hidden="true">↗</span>
            <h4>{t.emptyTitle}</h4>
            <p>{t.emptyBody}</p>
          </div>
        ) : (
          <div className={styles.documentList}>
            {items.map(item => (
              <article key={item.id} className={styles.documentCard}>
                <div className={styles.documentTop}>
                  <div className={styles.fileMark} aria-hidden="true">{item.contentType === "application/pdf" ? "PDF" : "IMG"}</div>
                  <div className={styles.fileIdentity}>
                    <h4>{item.originalFilename}</h4>
                    <p>{item.contentType} <span>·</span> {formatSize(item.sizeBytes)}</p>
                  </div>
                  <span className={styles.status}>{item.status.replaceAll("_", " ")}</span>
                </div>
                <dl className={styles.metadata}>
                  <div><dt>{t.received}</dt><dd>{formatDate(item.createdAt, locale)}</dd></div>
                  <div><dt>{t.ocrStatus}</dt><dd>{item.ocrStatus}</dd></div>
                </dl>
                <div className={styles.documentActions}>
                  <a href={"/api/bff/admin/documents/" + item.id + "/content"} target="_blank" rel="noopener noreferrer" className={styles.download}>
                    {t.download}<span aria-hidden="true">↗</span>
                  </a>
                  <details className={styles.ocr}>
                    <summary>{t.ocr}</summary>
                    <pre>{item.ocrPayload ? JSON.stringify(item.ocrPayload, null, 2) : t.noOcr}</pre>
                  </details>
                </div>
                <label className={styles.reviewField}>
                  <span>{t.reason}</span>
                  <textarea rows={2} value={reason[item.id] || ""} onChange={event => setReason(current => ({ ...current, [item.id]: event.target.value }))} maxLength={500} placeholder={t.reasonHint} />
                </label>
                <div className={styles.reviewActions}>
                  <button type="button" className={styles.approve} disabled={busy === item.id} onClick={() => review(item.id, "VERIFIED")}>{busy === item.id ? t.sending : t.verify}</button>
                  <button type="button" className={styles.reject} disabled={busy === item.id} onClick={() => review(item.id, "REJECTED")}>{t.reject}</button>
                  <button type="button" className={styles.secondary} disabled={busy === item.id} onClick={() => review(item.id, "REUPLOAD_REQUIRED")}>{t.reupload}</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}
