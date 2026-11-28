"use client";

import { useCallback, useEffect, useState } from "react";

type RequestItem = { id:string; documentType:string; description:string; dueAt:string|null; status:string; createdAt:string };

export default function MerchantDocumentCenter() {
  const [requests,setRequests]=useState<RequestItem[]>([]);
  const [files,setFiles]=useState<Record<string,File|null>>({});
  const [busy,setBusy]=useState<string|null>(null);
  const [error,setError]=useState("");
  const [success,setSuccess]=useState("");
  const load=useCallback(async()=>{
    const response=await fetch("/api/bff/api/v1/merchants/me/document-requests",{cache:"no-store"});
    if(!response.ok) throw new Error("Unable to load document requests");
    setRequests(await response.json());
  },[]);
  useEffect(()=>{load().catch(e=>setError(e.message));},[load]);
  async function submit(id:string) {
    const file=files[id];if(!file)return;
    setBusy(id);setError("");setSuccess("");
    try {
      const body=new FormData();body.append("file",file);
      const response=await fetch("/api/bff/api/v1/merchants/me/document-requests/"+id+"/documents",{method:"POST",body});
      if(!response.ok) throw new Error("Upload failed. Please try again.");
      setSuccess("Document submitted for review.");setFiles(current=>({...current,[id]:null}));await load();
    } catch(e) {setError(e instanceof Error?e.message:"Upload failed");}
    finally {setBusy(null);}
  }
  return <section className="space-y-4">
    <header><h2 className="text-xl font-semibold">Document verification</h2><p className="text-sm text-muted-foreground">Upload only the documents requested by KULHA. Your documents are private and used for verification.</p></header>
    {error&&<p role="alert" className="text-sm text-red-600">{error}</p>}
    {success&&<p role="status" className="text-sm">{success}</p>}
    {requests.length===0?<p>No documents requested at this time.</p>:requests.map(item=><article key={item.id} className="rounded-xl border p-4 space-y-3">
      <div><h3 className="font-medium">{item.documentType}</h3><p className="text-sm">{item.description}</p><p className="text-xs text-muted-foreground">Status: {item.status}{item.dueAt? " · Due "+new Date(item.dueAt).toLocaleDateString():""}</p></div>
      {["REQUESTED","REUPLOAD_REQUIRED"].includes(item.status)&&<div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input type="file" accept="image/jpeg,image/png,application/pdf" onChange={e=>setFiles(current=>({...current,[item.id]:e.target.files?.[0]??null}))} aria-label={"Select "+item.documentType}/>
        <button type="button" disabled={!files[item.id]||busy===item.id} onClick={()=>submit(item.id)} className="rounded-lg border px-4 py-2 disabled:opacity-50">{busy===item.id?"Uploading…":"Submit document"}</button>
      </div>}
    </article>)}
  </section>;
}
