"use client";

import { useCallback, useEffect, useState } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";

type DocumentItem={id:string;requestId:string;originalFilename:string;contentType:string;sizeBytes:number;status:string;ocrStatus:string;ocrPayload:unknown;createdAt:string};
const labels={fr:{title:"Dossier de vérification des documents",type:"Type de document",description:"Détails de la demande",request:"Demander le document",sending:"Envoi…",refresh:"Actualiser le dossier",download:"Télécharger le document original",ocr:"Données OCR",reason:"Motif ou instructions de vérification",verify:"Vérifier",reject:"Refuser",reupload:"Demander un nouvel envoi",loadError:"Impossible de charger le dossier",requestError:"Impossible de demander le document",reviewError:"Impossible d’enregistrer la décision"},en:{title:"Document verification dossier",type:"Document type",description:"Request details",request:"Request document",sending:"Sending…",refresh:"Refresh dossier",download:"Download original document",ocr:"OCR extraction data",reason:"Review reason or instructions",verify:"Verify",reject:"Reject",reupload:"Request re-upload",loadError:"Unable to load verification dossier",requestError:"Unable to request document",reviewError:"Unable to record review"},ar:{title:"ملف التحقق من الوثائق",type:"نوع الوثيقة",description:"تفاصيل الطلب",request:"طلب الوثيقة",sending:"جارٍ الإرسال…",refresh:"تحديث الملف",download:"تنزيل الوثيقة الأصلية",ocr:"بيانات التعرف الضوئي",reason:"سبب المراجعة أو التعليمات",verify:"تحقق",reject:"رفض",reupload:"طلب إعادة الإرسال",loadError:"تعذر تحميل ملف التحقق",requestError:"تعذر طلب الوثيقة",reviewError:"تعذر تسجيل القرار"}} as const;
export default function MerchantDocumentReview({merchantId,locale}:{merchantId:string;locale:SiteLocale}) {
  const t=labels[locale];
  const [items,setItems]=useState<DocumentItem[]>([]);
  const [type,setType]=useState("CNIE");
  const [description,setDescription]=useState(()=>locale==="fr"?"Téléversez une copie lisible de la carte nationale d’identité (CNIE).":locale==="ar"?"حمّل نسخة واضحة من البطاقة الوطنية للتعريف (CNIE).":"Upload a clear copy of the national identity card (CNIE).");
  const [reason,setReason]=useState<Record<string,string>>({});
  const [error,setError]=useState("");
  const [busy,setBusy]=useState("");
  const refresh=useCallback(async()=>{
    const response=await fetch("/api/bff/admin/merchants/"+merchantId+"/documents",{cache:"no-store"});
    if(!response.ok)throw new Error(t.loadError);
    const payload: unknown = await response.json();
    const documents = Array.isArray(payload) ? payload : payload && typeof payload === "object" && "items" in payload && Array.isArray(payload.items) ? payload.items : [];
    setItems(documents as DocumentItem[]);
  },[merchantId,t.loadError]);
  useEffect(()=>{Promise.resolve().then(()=>refresh()).catch(e=>setError(e.message));},[refresh]);
  async function requestDocument() {
    setBusy("request");setError("");
    try {
      const response=await fetch("/api/bff/admin/merchants/"+merchantId+"/document-requests",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({documentType:type,description})});
      if(!response.ok)throw new Error(t.requestError);
      await refresh();
    }catch(e){setError(e instanceof Error?e.message:"Request failed");}finally{setBusy("");}
  }
  async function review(id:string,decision:string) {
    setBusy(id);setError("");
    try {
      const response=await fetch("/api/bff/admin/documents/"+id+"/review",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({decision,reason:reason[id]||null})});
      if(!response.ok)throw new Error(t.reviewError);
      await refresh();
    }catch(e){setError(e instanceof Error?e.message:"Review failed");}finally{setBusy("");}
  }
  return <section className="space-y-5 rounded-xl border p-4">
    <h2 className="text-lg font-semibold">{t.title}</h2>
    {error&&<p role="alert" className="text-sm text-red-600">{error}</p>}
    <div className="space-y-2">
      <label className="block text-sm font-medium">{t.type}</label>
      <input value={type} onChange={e=>setType(e.target.value)} className="w-full rounded-md border p-2"/>
      <label className="block text-sm font-medium">{t.description}</label>
      <textarea value={description} onChange={e=>setDescription(e.target.value)} className="w-full rounded-md border p-2"/>
      <button type="button" onClick={requestDocument} disabled={busy==="request"||!type.trim()||!description.trim()} className="rounded-lg border px-4 py-2 disabled:opacity-50">{busy==="request"?t.sending:t.request}</button>
      <button type="button" onClick={()=>refresh().catch(e=>setError(e.message))} className="rounded-lg border px-4 py-2">{t.refresh}</button>
    </div>
    <div className="space-y-3">
      {items.map(item=><article key={item.id} className="space-y-3 rounded-lg border p-3">
        <div className="text-sm"><div className="font-medium">{item.originalFilename}</div><div>{item.contentType} · {Math.ceil(item.sizeBytes/1024)} KB · {item.status}</div><div>OCR: {item.ocrStatus}</div><div className="text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleString()}</div></div>
        <a href={"/api/bff/admin/documents/"+item.id+"/content"} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-lg border px-3 py-2 text-sm">{t.download}</a>
        <details><summary className="cursor-pointer text-sm">{t.ocr}</summary><pre className="max-h-64 overflow-auto whitespace-pre-wrap text-xs">{JSON.stringify(item.ocrPayload,null,2)}</pre></details>
        <textarea placeholder={t.reason} value={reason[item.id]||""} onChange={e=>setReason(current=>({...current,[item.id]:e.target.value}))} className="w-full rounded-md border p-2"/>
        <div className="flex flex-wrap gap-2"><button type="button" disabled={busy===item.id} onClick={()=>review(item.id,"VERIFIED")} className="rounded-lg border px-3 py-2">{t.verify}</button><button type="button" disabled={busy===item.id} onClick={()=>review(item.id,"REJECTED")} className="rounded-lg border px-3 py-2">{t.reject}</button><button type="button" disabled={busy===item.id} onClick={()=>review(item.id,"REUPLOAD_REQUIRED")} className="rounded-lg border px-3 py-2">{t.reupload}</button></div>
      </article>)}
    </div>
  </section>;
}
