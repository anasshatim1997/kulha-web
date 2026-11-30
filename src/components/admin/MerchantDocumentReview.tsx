"use client";

import { useCallback, useEffect, useState } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import styles from "./MerchantDocumentReview.module.css";

type DocumentRequestItem = {
  id: string;
  documentType: string;
  description: string;
  dueAt: string | null;
  status: string;
  createdAt: string;
};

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
    download: "Visualiser le document",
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
    reasonRequired: "Ajoutez un motif avant de refuser ou de demander un nouvel envoi.",
    requestSent: "Demande envoyée au commerçant."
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
    download: "Open document",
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
    reasonRequired: "Add a reason before rejecting or requesting a new upload.",
    requestSent: "The document request was sent to the shop owner."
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
    download: "عرض الوثيقة",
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
    reasonRequired: "أضف سبباً قبل الرفض أو طلب إعادة الإرسال.",
    requestSent: "تم إرسال طلب الوثيقة إلى صاحب المتجر."
  }
} as const;


function documentInstructions(locale: SiteLocale, type: string) {
  const suggestions: Record<string, Record<string, string>> = {
    fr: {
      CNIE: "Merci de transmettre une copie recto-verso, nette et en cours de validité de votre carte nationale d’identité (CNIE). Veillez à ce que votre photo, votre nom complet et le numéro de la carte soient parfaitement lisibles.",
      RC: "Merci de transmettre une copie récente et complète de votre registre de commerce (RC), avec le numéro d’immatriculation, la dénomination commerciale et les informations du tribunal clairement visibles.",
      ICE: "Merci de transmettre un document officiel indiquant votre identifiant commun de l’entreprise (ICE) à 15 chiffres ainsi que la dénomination légale de votre entreprise.",
      PATENT: "Merci de transmettre votre attestation de taxe professionnelle (patente) ou un document fiscal équivalent. Le nom de l’entreprise, l’activité et l’adresse doivent être lisibles.",
      OTHER: "Merci de préciser le nom du document demandé et de transmettre une copie complète, lisible et à jour. Veuillez vous assurer que toutes les informations utiles sont visibles."
    },
    en: {
      CNIE: "Please provide a clear, valid copy of both sides of your national identity card (CNIE). Make sure your photo, full name and card number are readable.",
      RC: "Please provide a recent, complete copy of your commercial register (RC), with the registration number, business name and court details clearly visible.",
      ICE: "Please provide an official document showing your 15-digit common company identifier (ICE) and your company's legal name.",
      PATENT: "Please provide your professional tax registration certificate (patente) or an equivalent tax document. The business name, activity and address must be readable.",
      OTHER: "Please specify the document required and provide a complete, current and readable copy. Make sure all relevant information is visible."
    },
    ar: {
      CNIE: "يرجى إرسال نسخة واضحة وسارية من وجهي البطاقة الوطنية للتعريف (CNIE)، مع التأكد من وضوح الصورة والاسم الكامل ورقم البطاقة.",
      RC: "يرجى إرسال نسخة حديثة وكاملة من السجل التجاري (RC)، مع إظهار رقم التسجيل والاسم التجاري ومعلومات المحكمة بوضوح.",
      ICE: "يرجى إرسال وثيقة رسمية تتضمن المعرف الموحد للمقاولة (ICE) المكوّن من 15 رقماً والاسم القانوني للمقاولة.",
      PATENT: "يرجى إرسال شهادة الضريبة المهنية (Patente) أو وثيقة ضريبية معادلة، مع وضوح اسم المقاولة والنشاط والعنوان.",
      OTHER: "يرجى تحديد اسم الوثيقة المطلوبة وإرسال نسخة كاملة وواضحة وحديثة، مع التأكد من ظهور جميع المعلومات الضرورية."
    }
  };
  return suggestions[locale][type] ?? suggestions[locale].OTHER;
}

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.ceil(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatOcrPayload(payload: unknown) {
  if (payload && typeof payload === "object" && "text" in payload && typeof payload.text === "string") return payload.text;
  return JSON.stringify(payload, null, 2);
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
  const [requests, setRequests] = useState<DocumentRequestItem[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [activeType, setActiveType] = useState<string>("CNIE");
  const [descriptions, setDescriptions] = useState<Record<string, string>>({ CNIE: documentInstructions(locale, "CNIE") });
  const [reason, setReason] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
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
    const requestResponse = await fetch("/api/bff/admin/merchants/" + merchantId + "/document-requests", { cache: "no-store" });
    if (!requestResponse.ok) throw new Error(t.loadError);
    const requestPayload: unknown = await requestResponse.json();
    setItems(documents as DocumentItem[]);
    setRequests(Array.isArray(requestPayload) ? requestPayload as DocumentRequestItem[] : []);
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

  const activeRequests = requests.filter(item => ["REQUESTED", "SUBMITTED", "VERIFIED", "REUPLOAD_REQUIRED"].includes(item.status));
  const requestedTypes = new Set(activeRequests.map(item => item.documentType));
  const editorTypes = selectedTypes.length ? selectedTypes : t.typeValues.filter(value => !requestedTypes.has(value));
  const editorType = editorTypes.includes(activeType) ? activeType : editorTypes[0] ?? "CNIE";

  async function requestDocument() {
    if (!selectedTypes.length) return;
    setBusy("request");
    setError("");
    setSuccess("");
    try {
      for (const documentType of selectedTypes) {
        const response = await fetch("/api/bff/admin/merchants/" + merchantId + "/document-requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ documentType, description: descriptions[documentType]?.trim() || documentInstructions(locale, documentType) })
        });
        if (!response.ok) throw new Error(t.requestError);
      }
      setSuccess(locale === "ar" ? "تم إرسال طلبات الوثائق المحددة." : locale === "en" ? "The selected document requests have been sent." : "Les demandes de documents sélectionnées ont été envoyées.");
      setSelectedTypes([]);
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
      {success && <p role="status" className={styles.success}>{success}</p>}

      <section className={styles.requestCard} aria-labelledby="document-request-title">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionNumber}>01</span>
          <div>
            <h3 id="document-request-title">{t.requestTitle}</h3>
            <p>{locale === "ar" ? "حدد الوثائق المطلوبة. ستظهر الطلبات المرسلة وحالتها هنا." : locale === "en" ? "Choose the documents the shop must provide. Existing requests and their status stay visible here." : "Sélectionnez les pièces à transmettre. Les demandes déjà envoyées et leur statut restent visibles ici."}</p>
          </div>
        </div>
        {requests.length > 0 && (
          <div className={styles.requestQueue} aria-label={locale === "ar" ? "الطلبات الحالية" : locale === "en" ? "Current document requests" : "Demandes de documents en cours"}>
            <div className={styles.queueHeading}>
              <strong>{locale === "ar" ? "متابعة الطلبات" : locale === "en" ? "Request tracking" : "Suivi des demandes"}</strong>
              <span>{requests.length}</span>
            </div>
            {requests.map(item => (
              <div className={styles.queueItem} key={item.id}>
                <div className={styles.queueCopy}>
                  <strong>{t.types[t.typeValues.indexOf(item.documentType as typeof t.typeValues[number])] || item.documentType}</strong>
                  <small>{item.description}</small>
                </div>
                <span className={styles.queueStatus} data-status={item.status}>{item.status.replaceAll("_", " ")}</span>
              </div>
            ))}
          </div>
        )}
        <fieldset className={styles.typePicker}>
          <legend>{locale === "ar" ? "الوثائق المطلوبة" : locale === "en" ? "Documents to request" : "Pièces à demander"}</legend>
          <div className={styles.typeOptions}>
            {t.typeValues.map((value, index) => {
              const alreadyRequested = requestedTypes.has(value);
              const checked = selectedTypes.includes(value);
              return (
                <label key={value} className={styles.typeOption} data-selected={checked} data-disabled={alreadyRequested}>
                  <input
                    type="checkbox"
                    value={value}
                    checked={checked}
                    disabled={alreadyRequested || busy === "request"}
                    onChange={() => {
                      const next = checked ? selectedTypes.filter(item => item !== value) : [...selectedTypes, value];
                      setSelectedTypes(next);
                      setActiveType(next.includes(activeType) ? activeType : next[0] ?? value);
                      setDescriptions(current => current[value] ? current : { ...current, [value]: documentInstructions(locale, value) });
                    }}
                  />
                  <span className={styles.typeOptionMark} aria-hidden="true">{alreadyRequested ? "✓" : checked ? "✓" : "+"}</span>
                  <span className={styles.typeOptionText}>
                    <strong>{t.types[index]}</strong>
                    <small>{alreadyRequested ? (locale === "ar" ? "طلب موجود بالفعل" : locale === "en" ? "Already requested" : "Déjà demandé") : checked ? (locale === "ar" ? "محدد" : locale === "en" ? "Selected" : "Sélectionné") : (locale === "ar" ? "إضافة إلى الطلب" : locale === "en" ? "Add to request" : "Ajouter à la demande")}</small>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        {editorTypes.length > 0 && (
          <div className={styles.instructionEditor}>
            <div className={styles.instructionTop}>
              <label htmlFor="document-instructions">{locale === "ar" ? "تعليمات الوثيقة" : locale === "en" ? "Instructions for selected document" : "Consignes pour le document sélectionné"}</label>
              <select value={editorType} onChange={event => setActiveType(event.target.value)}>
                {editorTypes.map(value => <option key={value} value={value}>{t.types[t.typeValues.indexOf(value as typeof t.typeValues[number])] || value}</option>)}
              </select>
            </div>
            <textarea
              id="document-instructions"
              rows={4}
              value={descriptions[editorType] ?? documentInstructions(locale, editorType)}
              onChange={event => setDescriptions(current => ({ ...current, [editorType]: event.target.value }))}
              maxLength={2000}
            />
            <small>{locale === "ar" ? "يمكنك تخصيص التعليمات لكل وثيقة قبل الإرسال." : locale === "en" ? "Instructions are saved separately for each selected document." : "Les consignes sont personnalisables séparément pour chaque document sélectionné."}</small>
          </div>
        )}
        <div className={styles.requestFooter}>
          <span>{selectedTypes.length ? (locale === "ar" ? selectedTypes.length + " وثيقة محددة" : locale === "en" ? selectedTypes.length + " selected" : selectedTypes.length + " pièce(s) sélectionnée(s)") : (locale === "ar" ? "لم يتم تحديد وثائق" : locale === "en" ? "No documents selected" : "Aucune pièce sélectionnée")}</span>
          <button type="button" className={styles.primary} onClick={requestDocument} disabled={busy === "request" || selectedTypes.length === 0}>
            {busy === "request" ? t.sending : (locale === "ar" ? "إرسال الطلبات المحددة" : locale === "en" ? "Send selected requests" : "Envoyer les demandes sélectionnées")}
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
                <div className={styles.preview}>
                  <iframe src={"/api/bff/admin/documents/" + item.id + "/content"} title={item.originalFilename} loading="lazy" referrerPolicy="no-referrer" />
                </div>
                <div className={styles.documentActions}>
                  <a href={"/api/bff/admin/documents/" + item.id + "/content"} target="_blank" rel="noopener noreferrer" className={styles.download}>
                    {t.download}<span aria-hidden="true">↗</span>
                  </a>
                  <details className={styles.ocr} open>
                    <summary>{t.ocr}</summary>
                    <pre>{item.ocrPayload ? formatOcrPayload(item.ocrPayload) : t.noOcr}</pre>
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
