"use client";

import { casablancaTimeZone } from "@/lib/time/casablanca";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, CalendarDays, CheckCircle2, Clock3, FileText, Paperclip, Upload, X } from "lucide-react";
import { api } from "@/lib/api/client";
import { describeError } from "@/lib/api/errors";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import styles from "./MerchantDocumentCenter.module.css";

type Requirement = {
  id: string; code: string; title: string; instructions: string | null; required: boolean;
  status: "REQUESTED" | "SUBMITTED" | "ACCEPTED" | "REJECTED"; requestMessage: string | null;
  dueAt: string | null; requestedAt: string | null; uploadedAt: string | null;
  reviewedAt: string | null; fileName: string | null; contentType: string | null; fileSize: number | null;
};
type Selection = { file?: File; front?: File; back?: File; error?: string };
type ApiDocumentRequest = {
  id: string;
  documentType: string;
  description: string;
  dueAt: string | null;
  status: "REQUESTED" | "SUBMITTED" | "VERIFIED" | "REJECTED" | "REUPLOAD_REQUIRED";
  createdAt: string;
};
export type MerchantTeamMessage = { message: string; authorFirstName: string; createdAt: string };
const text = {
  fr: { heading:"Documents à transmettre", stateLabel:"SUIVI DU DOSSIER", requestedCount:"Documents demandés", lastUpdate:"Dernière mise à jour", noUpdate:"Aucune mise à jour", teamTitle:"Message de l’équipe", teamLabel:"équipe KULHA!", none:"Aucun document demandé", noneBody:"Aucune action n’est requise de votre part pour le moment. Lorsqu’une pièce sera nécessaire, elle apparaîtra ici avec les consignes de l’équipe.", count:"pièces reçues", front:"Recto", back:"Verso", pdf:"Ou joindre un PDF recto-verso", take:"Choisir un fichier", change:"Changer", remove:"Retirer", send:"Envoyer à l’équipe", sending:"Envoi en cours…", missing:"Ajoutez les deux faces pour envoyer la CNIE.", formats:"JPG, PNG ou PDF · 10 Mo maximum", due:"À transmettre avant le", requested:"Demandé le", sent:"Envoyé", received:"Reçu", accepted:"Validé", optional:"Facultatif", error:"Impossible de charger les demandes.", uploadError:"Le fichier n’a pas pu être envoyé.", type:"Choisissez un fichier JPG, PNG ou PDF.", size:"Le fichier ne doit pas dépasser 10 Mo.", emptyFile:"Ajoutez au moins un document complet pour continuer.", updated:"Dernière mise à jour", noInstructions:"Consultez les indications de l’équipe KULHA! pour ce document.", requestTitle:"Demande de l’équipe KULHA!", complete:"Tous les documents envoyés", partial:"Les documents complets ont été envoyés. Les autres restent à transmettre.", },
  en: { heading:"Documents to submit", stateLabel:"APPLICATION STATUS", requestedCount:"Documents requested", lastUpdate:"Last updated", noUpdate:"No update yet", teamTitle:"Team message", teamLabel:"KULHA! team", none:"No documents requested", noneBody:"No action is needed from you right now. If a document is required, it will appear here with the team’s instructions.", count:"documents received", front:"Front", back:"Back", pdf:"Or attach a two-sided PDF", take:"Choose a file", change:"Change", remove:"Remove", send:"Send to the team", sending:"Sending…", missing:"Attach both sides to submit your CNIE.", formats:"JPG, PNG or PDF · 10 MB maximum", due:"Submit before", requested:"Requested", sent:"Submitted", received:"Received", accepted:"Accepted", optional:"Optional", error:"Could not load document requests.", uploadError:"The file could not be uploaded.", type:"Choose a JPG, PNG or PDF file.", size:"The file must not exceed 10 MB.", emptyFile:"Attach at least one complete document to continue.", updated:"Last updated", noInstructions:"See the KULHA! team instructions for this document.", requestTitle:"Request from the KULHA! team", complete:"All documents submitted", partial:"Complete documents were sent. The remaining requests are still pending.", },
  ar: { heading:"الوثائق المطلوبة", stateLabel:"متابعة الملف", requestedCount:"الوثائق المطلوبة", lastUpdate:"آخر تحديث", noUpdate:"لا يوجد تحديث بعد", teamTitle:"رسالة الفريق", teamLabel:"فريق KULHA!", none:"لا توجد وثائق مطلوبة", noneBody:"لا يلزمك اتخاذ أي إجراء حالياً. عند الحاجة إلى وثيقة، ستظهر هنا مع تعليمات الفريق.", count:"وثائق مستلمة", front:"الوجه الأمامي", back:"الوجه الخلفي", pdf:"أو إرفاق ملف PDF للوجهين", take:"اختر ملفاً", change:"تغيير", remove:"إزالة", send:"إرسال إلى الفريق", sending:"جارٍ الإرسال…", missing:"أرفق وجهي البطاقة لإرسالها.", formats:"JPG أو PNG أو PDF · 10 ميغابايت كحد أقصى", due:"يرجى الإرسال قبل", requested:"تاريخ الطلب", sent:"تم الإرسال", received:"تم الاستلام", accepted:"تم القبول", optional:"اختياري", error:"تعذر تحميل طلبات الوثائق.", uploadError:"تعذر إرسال الملف.", type:"اختر ملف JPG أو PNG أو PDF.", size:"يجب ألا يتجاوز حجم الملف 10 ميغابايت.", emptyFile:"أرفق وثيقة كاملة واحدة على الأقل للمتابعة.", updated:"آخر تحديث", noInstructions:"راجع تعليمات فريق KULHA! لهذه الوثيقة.", requestTitle:"طلب من فريق KULHA!", complete:"تم إرسال جميع الوثائق", partial:"تم إرسال الوثائق المكتملة، وما تبقى لا يزال مطلوباً.", },
} as const;

function date(value: string | null, locale: SiteLocale) {
  if (!value) return "";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : locale === "en" ? "en-MA" : "fr-MA", { day:"numeric", month:"short", year:"numeric", timeZone:casablancaTimeZone(value) }).format(new Date(value));
}
function mime(file: File) {
  if (["application/pdf","image/jpeg","image/png"].includes(file.type)) return file.type;
  const ext=file.name.split(".").pop()?.toLowerCase();
  return ext==="pdf"?"application/pdf":ext==="jpg"||ext==="jpeg"?"image/jpeg":ext==="png"?"image/png":"";
}
function valid(file: File, t: typeof text.fr | typeof text.en | typeof text.ar) {
  if (file.size > 10*1024*1024) return t.size;
  if (!mime(file)) return t.type;
  return "";
}
async function combineSides(front: File, back: File) {
  const [a,b]=await Promise.all([createImageBitmap(front),createImageBitmap(back)]);
  const scale=Math.min(1,1800/Math.max(a.width,b.width)), width=Math.round(Math.max(a.width,b.width)*scale);
  const ah=Math.round(a.height*scale), bh=Math.round(b.height*scale), canvas=document.createElement("canvas");
  canvas.width=width; canvas.height=ah+bh+24;
  const ctx=canvas.getContext("2d"); if(!ctx) throw new Error("Canvas unavailable");
  ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(a,0,0,width,ah);ctx.drawImage(b,0,ah+24,width,bh);a.close();b.close();
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(v=>v?resolve(v):reject(new Error("Image conversion failed")),"image/jpeg",.9));
  return new File([blob],"cnie-recto-verso.jpg",{type:"image/jpeg"});
}

export function MerchantTeamMessageCard({ message, locale }: { message: MerchantTeamMessage; locale: SiteLocale }) {
  const t=text[locale];
  const author=message.authorFirstName==="L’équipe KULHA!"?message.authorFirstName:message.authorFirstName+" · "+t.teamLabel;
  const stamp=new Intl.DateTimeFormat(locale==="ar"?"ar-MA":locale==="en"?"en-MA":"fr-MA",{timeZone:casablancaTimeZone(message.createdAt),day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}).format(new Date(message.createdAt));
  return <section className={styles.teamMessageCard} aria-label={t.teamTitle}>
    <header><h2>{t.teamTitle}</h2><time dateTime={message.createdAt}>{stamp}</time></header>
    <div className={styles.teamMessageBody}><span aria-hidden="true">{message.authorFirstName.slice(0,1).toLocaleUpperCase(locale)}</span><div><strong>{author}</strong><p>{message.message}</p></div></div>
  </section>;
}

export function MerchantDocumentCenter({ locale, embedded = false, onWorkflowStatusChange, onTeamMessageChange }: { locale: SiteLocale; embedded?: boolean; onWorkflowStatusChange?: (status: "LOADING" | "ERROR" | "ACTION_REQUIRED" | "RECEIVED" | "ACCEPTED") => void; onTeamMessageChange?: (message: MerchantTeamMessage | null) => void }) {
  const t=text[locale], [documents,setDocuments]=useState<Requirement[]>([]), [selection,setSelection]=useState<Record<string,Selection>>({});
  const [loading,setLoading]=useState(true), [error,setError]=useState(""), [sending,setSending]=useState(false), [notice,setNotice]=useState("");
  const fetchDocumentData=useCallback(async()=>{
    let requests=await api.get<ApiDocumentRequest[]>("/merchants/me/document-requests");
    if(requests.length===0){
      const description=locale==="ar"?"يرجى إرسال وجهي بطاقة التعريف الوطنية أو ملف PDF واحد.":locale==="en"?"Please submit both sides of your national identity card or one PDF file.":"Veuillez transmettre les deux faces de votre CNIE ou un seul fichier PDF.";
      const created=await api.post<ApiDocumentRequest>("/merchants/me/document-requests",{documentType:"CNIE",description});
      requests=[created];
    }
    const items:Requirement[]=requests.map(request=>({
      id:request.id,
      code:request.documentType,
      title:request.documentType==="CNIE"?"Carte nationale d’identité / CNIE":request.documentType,
      instructions:request.description,
      required:true,
      status:request.status==="VERIFIED"?"ACCEPTED":request.status==="SUBMITTED"?"SUBMITTED":request.status==="REJECTED"?"REJECTED":"REQUESTED",
      requestMessage:request.description,
      dueAt:request.dueAt,
      requestedAt:request.createdAt,
      uploadedAt:request.status==="SUBMITTED"||request.status==="VERIFIED"||request.status==="REJECTED"?request.createdAt:null,
      reviewedAt:request.status==="VERIFIED"||request.status==="REJECTED"?request.createdAt:null,
      fileName:null,
      contentType:null,
      fileSize:null,
    }));
    return [items,undefined] as const;
  },[locale]);
  const refresh=useCallback(async()=>{try{const [items,message]=await fetchDocumentData();setDocuments(items);setError("");onTeamMessageChange?.(message??null);}catch(e){setError(describeError(e)||t.error);}finally{setLoading(false);}},[fetchDocumentData,onTeamMessageChange,t.error]);
  const retryRefresh=()=>{setError("");setLoading(true);void refresh();};
  useEffect(()=>{
    let active=true;
    fetchDocumentData().then(([items,message])=>{
      if(!active)return;
      setDocuments(items);setError("");onTeamMessageChange?.(message??null);
    }).catch(e=>{if(active)setError(describeError(e)||t.error);}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[fetchDocumentData,onTeamMessageChange,t.error]);
  const actionable=documents.filter(d=>d.status==="REQUESTED" && d.code!=="PATENT");
  const received=documents.filter(d=>d.code!=="PATENT" && (d.status==="SUBMITTED" || d.status==="ACCEPTED")).length;
  const completeIds=useMemo(()=>actionable.filter(d=>d.code==="CNIE"?(Boolean(selection[d.id]?.file&&mime(selection[d.id]!.file! )==="application/pdf")||Boolean(selection[d.id]?.front&&selection[d.id]?.back)):Boolean(selection[d.id]?.file)).map(d=>d.id),[actionable,selection]);
  const status=loading?"LOADING":error?"ERROR":actionable.length>0?"ACTION_REQUIRED":"RECEIVED";
  useEffect(()=>{onWorkflowStatusChange?.(status);},[onWorkflowStatusChange,status]);
  function choose(id:string, key:"file"|"front"|"back", file?:File) {
    if(!file)return; const issue=key!=="file" && !["image/jpeg","image/png"].includes(mime(file)) ? t.type : valid(file,t);
    const cnie=documents.some(doc=>doc.id===id&&doc.code==="CNIE"); setSelection(prev=>({...prev,[id]:{...prev[id],...(cnie&&key==="file"?{front:undefined,back:undefined}:cnie&&key!=="file"?{file:undefined}:{}),[key]:issue?undefined:file,error:issue}}));
  }
  function remove(id:string,key:"file"|"front"|"back") {setSelection(prev=>({...prev,[id]:{...prev[id],[key]:undefined,error:""}}));}
  async function submit() {
    const ready=actionable.filter(d=>completeIds.includes(d.id)); if(!ready.length){setNotice(t.emptyFile);return;}
    setSending(true);setNotice("");let failed=false;
    for(const doc of ready){
      try{
        const chosen=selection[doc.id]; let file=chosen?.file;
        if(doc.code==="CNIE" && !file && chosen?.front && chosen?.back) file=await combineSides(chosen.front,chosen.back);
        if(!file)continue;
        const issue=valid(file,t); if(issue){failed=true;setSelection(prev=>({...prev,[doc.id]:{...prev[doc.id],error:issue}}));continue;}
        const form=new FormData();
        form.append("file",file,file.name);
        await api.post("/merchants/me/document-requests/"+doc.id+"/documents",form,{timeoutMs:60000});
        setSelection(prev=>({...prev,[doc.id]:{}}));
      }catch{failed=true;setSelection(prev=>({...prev,[doc.id]:{...prev[doc.id],error:t.uploadError}}));}
    }
    await refresh();setNotice(failed?t.uploadError:ready.length===actionable.length?t.complete:t.partial);setSending(false);
  }
  const total=documents.filter(d=>d.code!=="PATENT").length;
  const lastUpdated=documents.flatMap(d=>[d.reviewedAt,d.uploadedAt,d.requestedAt]).filter((v):v is string=>Boolean(v)).sort((a,b)=>new Date(b).getTime()-new Date(a).getTime())[0]??null;
  return <section className={styles.panel+" "+styles.rebuiltCenter+(embedded?" "+styles.embedded:"")} dir={locale==="ar"?"rtl":"ltr"} aria-label={t.heading}>
    {loading&&<div className={styles.loading} aria-busy="true"><span/><span/></div>}
    {error&&<div className={styles.errorState} role="alert"><AlertCircle size={18}/>{error}<button type="button" onClick={retryRefresh}>{locale==="fr"?"Réessayer":locale==="ar"?"إعادة المحاولة":"Try again"}</button></div>}
    {!loading&&!error&&actionable.length===0&&<div className={styles.emptyStateWrap}><div className={styles.emptyStats}><div><span>{t.requestedCount}</span><strong>{actionable.length}</strong></div><div><span>{t.lastUpdate}</span><strong>{lastUpdated?date(lastUpdated,locale):t.noUpdate}</strong></div></div><div className={styles.noRequests}><span className={styles.stateIcon}><CheckCircle2 size={26}/></span><div><p className={styles.stateEyebrow}>{t.stateLabel}</p><h2>{t.none}</h2><p>{t.noneBody}</p></div></div></div>}
    {!loading&&!error&&actionable.length>0&&<>
      <header className={styles.requestListHeader}><div><p className={styles.stateEyebrow}>{t.heading}</p><h2>{actionable.length? t.heading : t.complete}</h2></div><span className={styles.requestCount}>{received} / {total} {t.count}</span></header>
      <div className={styles.requestRows}>{actionable.map(doc=>{
        const selected=selection[doc.id]??{}, cnie=doc.code==="CNIE", done=doc.status!=="REQUESTED";
        const fileLabel=(f?:File)=>f?.name;
        return <article className={styles.requestRow} key={doc.id}>
          <div className={styles.requestRowTop}><div className={styles.requestTitleWrap}><span className={styles.requestFileIcon}><FileText size={20}/></span><div><h3>{doc.title}</h3><p>{doc.required?"":t.optional}</p></div></div>
            <span className={done?styles.statusDone:styles.statusPending}>{doc.status==="ACCEPTED"?t.accepted:done?t.received:locale==="fr"?"À transmettre":locale==="ar"?"بانتظار الإرسال":"To submit"}</span>
          </div>
          {(doc.instructions||doc.requestMessage)&&<div className={styles.rowInstructions}><strong>{t.requestTitle}</strong><p>{doc.instructions||doc.requestMessage}</p></div>}
          <p className={styles.requestDate}>{doc.dueAt?<><CalendarDays size={14}/>{t.due} {date(doc.dueAt,locale)}</>:doc.requestedAt?<><Clock3 size={14}/>{t.requested} {date(doc.requestedAt,locale)}</>:null}</p>
          {done?<div className={styles.uploadedFile}><CheckCircle2 size={18}/><span>{doc.fileName||t.received}</span><small>{doc.status==="ACCEPTED"?t.accepted:t.sent}</small></div>:
          cnie?<><div className={styles.faceGrid}>{(["front","back"] as const).map(side=><div className={styles.faceTile} key={side}><div className={styles.faceTileHead}><strong>{side==="front"?t.front:t.back}</strong>{selected[side]&&<span>{selected[side]!.name}</span>}</div><label className={styles.fileAction} htmlFor={doc.id+"-"+side}><Paperclip size={16}/>{selected[side]?t.change:t.take}</label><input id={doc.id+"-"+side} type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" capture="environment" className={styles.fileInput} onChange={e=>{choose(doc.id,side,e.target.files?.[0]);e.target.value="";}}/>{selected[side]&&<button type="button" className={styles.removeFile} onClick={()=>remove(doc.id,side)}><X size={14}/>{t.remove}</button>}</div>)}</div><div className={styles.cniePdfChoice}><label htmlFor={doc.id+"-file"}><FileText size={16}/>{selected.file?selected.file.name:t.pdf}</label>{selected.file&&<button type="button" onClick={()=>remove(doc.id,"file")}>{t.remove}</button>}<input id={doc.id+"-file"} type="file" accept="application/pdf,.pdf" className={styles.fileInput} onChange={e=>{choose(doc.id,"file",e.target.files?.[0]);e.target.value="";}}/></div></>:
          <div className={styles.singleFileTile}>{selected.file?<><FileText size={18}/><span>{fileLabel(selected.file)}</span><button type="button" onClick={()=>remove(doc.id,"file")}>{t.remove}</button><label htmlFor={doc.id+"-file"}>{t.change}</label></>:<label htmlFor={doc.id+"-file"}><Upload size={18}/>{t.take}</label>}<input id={doc.id+"-file"} type="file" accept="image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf" className={styles.fileInput} onChange={e=>{choose(doc.id,"file",e.target.files?.[0]);e.target.value="";}}/></div>}
          {selected.error&&<p className={styles.rowError} role="alert"><AlertCircle size={15}/>{selected.error}</p>}
          {cnie&&selected.front&&!selected.back&&<p className={styles.rowHint}>{locale==="fr"?"Il manque le verso":locale==="ar"?"الوجه الخلفي غير مرفق":"Back side is missing"}</p>}
          <p className={styles.fileFormats}>{t.formats}</p>
        </article>;
      })}</div>
      <footer className={styles.sendFooter}><div><strong>{received} / {total} {t.count}</strong>{notice&&<p role="status">{notice}</p>}</div><button type="button" className={styles.sendAll} disabled={sending||completeIds.length===0} onClick={()=>void submit()}>{sending?t.sending:t.send}</button></footer>
    </>}
  </section>;
}
