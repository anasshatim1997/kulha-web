"use client";

import { useCallback, useEffect, useState } from "react";

type DocumentItem={id:string;requestId:string;originalFilename:string;contentType:string;sizeBytes:number;status:string;ocrStatus:string;ocrPayload:unknown;createdAt:string};
export default function MerchantDocumentReview({merchantId}:{merchantId:string}) {
  const [items,setItems]=useState<DocumentItem[]>([]);
  const [type,setType]=useState("CNIE");
  const [description,setDescription]=useState("Upload a clear copy of the national identity card (CNIE).");
  const [reason,setReason]=useState<Record<string,string>>({});
  const [error,setError]=useState("");
  const [busy,setBusy]=useState("");
  const refresh=useCallback(async()=>{
    const response=await fetch("/api/bff/api/v1/admin/merchants/"+merchantId+"/documents",{cache:"no-store"});
    if(!response.ok)throw new Error("Unable to load verification dossier");
    setItems(await response.json());
  },[merchantId]);
  useEffect(()=>{refresh().catch(e=>setError(e.message));},[refresh]);
  async function requestDocument() {
    setBusy("request");setError("");
    try {
      const response=await fetch("/api/bff/api/v1/admin/merchants/"+merchantId+"/document-requests",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({documentType:type,description})});
      if(!response.ok)throw new Error("Unable to request document");
      await refresh();
    }catch(e){setError(e instanceof Error?e.message:"Request failed");}finally{setBusy("");}
  }
  async function review(id:string,decision:string) {
    setBusy(id);setError("");
    try {
      const response=await fetch("/api/bff/api/v1/admin/documents/"+id+"/review",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({decision,reason:reason[id]||null})});
      if(!response.ok)throw new Error("Unable to record review");
      await refresh();
    }catch(e){setError(e instanceof Error?e.message:"Review failed");}finally{setBusy("");}
  }
  return <section className="space-y-5 rounded-xl border p-4">
    <h2 className="text-lg font-semibold">Document verification dossier</h2>
    {error&&<p role="alert" className="text-sm text-red-600">{error}</p>}
    <div className="space-y-2">
      <label className="block text-sm font-medium">Document type</label>
      <input value={type} onChange={e=>setType(e.target.value)} className="w-full rounded-md border p-2"/>
      <label className="block text-sm font-medium">Request details</label>
      <textarea value={description} onChange={e=>setDescription(e.target.value)} className="w-full rounded-md border p-2"/>
      <button type="button" onClick={requestDocument} disabled={busy==="request"||!type.trim()||!description.trim()} className="rounded-lg border px-4 py-2 disabled:opacity-50">{busy==="request"?"Sending…":"Request document"}</button>
      <button type="button" onClick={()=>refresh().catch(e=>setError(e.message))} className="rounded-lg border px-4 py-2">Refresh dossier</button>
    </div>
    <div className="space-y-3">
      {items.map(item=><article key={item.id} className="space-y-3 rounded-lg border p-3">
        <div className="text-sm"><div className="font-medium">{item.originalFilename}</div><div>{item.contentType} · {Math.ceil(item.sizeBytes/1024)} KB · {item.status}</div><div>OCR: {item.ocrStatus}</div><div className="text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleString()}</div></div>
        <a href={"/api/bff/api/v1/admin/documents/"+item.id+"/content"} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-lg border px-3 py-2 text-sm">Download original document</a>
        <details><summary className="cursor-pointer text-sm">OCR extraction data</summary><pre className="max-h-64 overflow-auto whitespace-pre-wrap text-xs">{JSON.stringify(item.ocrPayload,null,2)}</pre></details>
        <textarea placeholder="Review reason or instructions" value={reason[item.id]||""} onChange={e=>setReason(current=>({...current,[item.id]:e.target.value}))} className="w-full rounded-md border p-2"/>
        <div className="flex flex-wrap gap-2"><button type="button" disabled={busy===item.id} onClick={()=>review(item.id,"VERIFIED")} className="rounded-lg border px-3 py-2">Verify</button><button type="button" disabled={busy===item.id} onClick={()=>review(item.id,"REJECTED")} className="rounded-lg border px-3 py-2">Reject</button><button type="button" disabled={busy===item.id} onClick={()=>review(item.id,"REUPLOAD_REQUIRED")} className="rounded-lg border px-3 py-2">Request re-upload</button></div>
      </article>)}
    </div>
  </section>;
}
