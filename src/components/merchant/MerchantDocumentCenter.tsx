"use client";

import { useCallback, useEffect, useState } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";

type RequestItem = { id:string; documentType:string; description:string; dueAt:string|null; status:string; createdAt:string };

const labels={fr:{title:"Vérification des documents",lead:"Téléversez uniquement les documents demandés par KULHA. Vos documents restent privés et servent à la vérification.",empty:"Aucun document demandé pour le moment.",status:"Statut",due:"Échéance",submit:"Envoyer le document",uploading:"Téléversement…",success:"Document envoyé pour vérification.",error:"Échec du téléversement. Réessayez.",tooLarge:"Le fichier doit faire 10 Mo maximum.",loadError:"Impossible de charger les demandes de documents."},en:{title:"Document verification",lead:"Upload only the documents requested by KULHA. Your documents are private and used for verification.",empty:"No documents requested at this time.",status:"Status",due:"Due",submit:"Submit document",uploading:"Uploading…",success:"Document submitted for review.",error:"Upload failed. Please try again.",tooLarge:"The file must be 10 MB or smaller.",loadError:"Unable to load document requests."},ar:{title:"التحقق من الوثائق",lead:"حمّل الوثائق التي طلبتها كُلحا فقط. تبقى وثائقك خاصة وتُستخدم لأغراض التحقق.",empty:"لا توجد وثائق مطلوبة حالياً.",status:"الحالة",due:"آخر أجل",submit:"إرسال الوثيقة",uploading:"جارٍ التحميل…",success:"تم إرسال الوثيقة للمراجعة.",error:"فشل التحميل. حاول مرة أخرى.",tooLarge:"يجب ألا يتجاوز حجم الملف 10 ميغابايت.",loadError:"تعذر تحميل طلبات الوثائق."}} as const;
export default function MerchantDocumentCenter({locale}:{locale:SiteLocale}) {
  const t=labels[locale];
  const [requests,setRequests]=useState<RequestItem[]>([]);
  const [files,setFiles]=useState<Record<string,File|null>>({});
  const [busy,setBusy]=useState<string|null>(null);
  const [error,setError]=useState("");
  const [success,setSuccess]=useState("");
  const load=useCallback(async()=>{
    const response=await fetch("/api/bff/merchants/me/document-requests",{cache:"no-store"});
    if(!response.ok) throw new Error(t.loadError);
    setRequests(await response.json());
  },[t.loadError]);
  useEffect(()=>{Promise.resolve().then(()=>load()).catch(e=>setError(e.message));},[load]);
  async function submit(id:string) {
    const file=files[id];if(!file)return;
    setBusy(id);setError("");setSuccess("");
    try {
      const body=new FormData();body.append("file",file);
      const response=await fetch("/api/bff/merchants/me/document-requests/"+id+"/documents",{method:"POST",body});
      if(!response.ok) throw new Error(t.error);
      setSuccess(t.success);setFiles(current=>({...current,[id]:null}));await load();
    } catch(e) {setError(e instanceof Error?e.message:"Upload failed");}
    finally {setBusy(null);}
  }
  return <section className="space-y-4">
    <header><h2 className="text-xl font-semibold">{t.title}</h2><p className="text-sm text-muted-foreground">{t.lead}</p></header>
    {error&&<p role="alert" className="text-sm text-red-600">{error}</p>}
    {success&&<p role="status" className="text-sm">{success}</p>}
    {requests.length===0?<p>{t.empty}</p>:requests.map(item=><article key={item.id} className="rounded-xl border p-4 space-y-3">
      <div><h3 className="font-medium">{item.documentType}</h3><p className="text-sm">{item.description}</p><p className="text-xs text-muted-foreground">{t.status}: {item.status}{item.dueAt? " · "+t.due+" "+new Date(item.dueAt).toLocaleDateString():""}</p></div>
      {["REQUESTED","REUPLOAD_REQUIRED"].includes(item.status)&&<div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input type="file" accept="image/jpeg,image/png,application/pdf" onChange={e=>{const file=e.target.files?.[0]??null;if(file&&file.size>10*1024*1024){setError(t.tooLarge);setFiles(current=>({...current,[item.id]:null}));e.target.value="";return;}setError("");setFiles(current=>({...current,[item.id]:file}));}} aria-label={"Select "+item.documentType}/>
        <button type="button" disabled={!files[item.id]||busy===item.id} onClick={()=>submit(item.id)} className="rounded-lg border px-4 py-2 disabled:opacity-50">{busy===item.id?t.uploading:t.submit}</button>
      </div>}
    </article>)}
  </section>;
}
