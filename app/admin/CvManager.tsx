"use client";

import { useRefreshKey } from "./useAdminSync";
import { useEffect, useState, type FormEvent } from "react";
import { FileText, Upload, Trash2, Download, LockKeyhole } from "lucide-react";
import s from "./admin.module.css";
import {adminJson,AdminFailure,report} from "./errors/issues";

type Status = {exists:boolean;updated?:string|null};
async function call(method:string, body?:FormData,refresh?:()=>void):Promise<Status> {
  const read=method==="GET";
  return adminJson("/admin/cv", {method,body,headers:{"x-personalhq":"1"},cache:"no-store"},
    {area:"CV",operation:read?"Load":method==="POST"?"Upload":"Remove",write:!read,
      retry:read?refresh:undefined,review:read?undefined:refresh,valid:v=>read?typeof v.exists==="boolean":v.ok===true});
}

export default function CvManager() {
  const [status,setStatus] = useState<Status|null>(null);
  const [error,setError] = useState("");
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const [revision,setRevision] = useState(0);
  const [file,setFile] = useState<File|null>(null);
  const [draftUrl,setDraftUrl] = useState("");
  useEffect(()=>()=>{if(draftUrl)URL.revokeObjectURL(draftUrl)},[draftUrl]);
  const locked = error === "Sign in required";
  const changes=useRefreshKey("CV");
  const preview = (!locked && draftUrl) || "/cv?preview&v="+encodeURIComponent(status?.updated??revision);
  useEffect(() => {
    if (busy || file) return;
    let active = true;
    call("GET",undefined,()=>setRevision(n=>n+1)).then(data=>{if(active){setStatus(data);setError("")}}).catch(e=>{if(active)setError(e instanceof AdminFailure&&e.code==="ADM-AUTH-001"?"Sign in required":e.message)});
    return ()=>{active=false};
  },[revision,changes,busy,file]);
  async function upload(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);setError("");setMessage("");
    try {
      await call("POST",new FormData(form),()=>setRevision(n=>n+1));
      form.reset();setFile(null);setDraftUrl("");setMessage("CV uploaded successfully.");setStatus({exists:true});setRevision(value=>value+1);
    } catch(e) {setError((e as Error).message)} finally {setBusy(false)}
  }
  async function remove() {
    if (!confirm("Remove the uploaded CV? The original portfolio CV will be used.")) return;
    setBusy(true);setError("");setMessage("");
    try {await call("DELETE",undefined,()=>setRevision(n=>n+1));setMessage("Uploaded CV removed.");setStatus({exists:false});setRevision(value=>value+1)}
    catch(e){setError((e as Error).message)} finally{setBusy(false)}
  }
  return <section className={s.cvPage}>
    <header><h1>CV management</h1><p>Manage the PDF visitors download from your portfolio.</p></header>
    <div className={s.cvControls}>
    <div className={s.cvCurrent}>
      <div className={s.cvFile}><FileText/><div><h2>Current CV</h2>
        <p>{locked || (!status && error) ? "Public portfolio PDF" : !status ? "Checking CV…" : status.exists ? "Uploaded PDF" : "Original portfolio PDF"}
        {!locked && status?.updated && <> · Updated {new Date(status.updated).toLocaleString()}</>}</p>
      </div></div>
      <div className={s.cvActions}><a href="/cv" download><Download/> Download CV</a>{!locked && status?.exists && <button disabled={busy} onClick={remove}><Trash2/> Remove</button>}</div>
    </div>
    {locked ? <div className={s.cvLogin}><LockKeyhole/><p>Sign in to upload or remove a CV.</p><a href="#settings">Open Settings</a></div> :
    status && <form className={s.sourceCard} onSubmit={upload}>
      <h2>{status.exists?"Replace CV":"Upload CV"}</h2>
      <label className={s.cvPicker}>
        <Upload/><strong>{file?.name || "Choose a PDF"}</strong>
        <span>{file ? Math.ceil(file.size/1024)+" KB · Choose another file" : "PDF up to 5 MB"}</span>
        <input aria-label="Choose PDF" name="file" type="file" accept=".pdf,application/pdf" required disabled={busy} onChange={event=>{
          const selected=event.target.files?.[0]??null;
          setFile(selected);setMessage("");
          const valid=selected && selected.size>0 && selected.size<=5242880 && /\.pdf$/i.test(selected.name) && selected.type==="application/pdf";
          if(selected&&!valid)report({area:"CV",operation:"Choose PDF"},selected.size>5242880?"ADM-FILE-001":"ADM-FILE-002");
          setDraftUrl(valid ? URL.createObjectURL(selected) : "");
          setError(selected && !valid?"Choose a valid PDF up to 5 MB.":"");
        }}/>
      </label>
      {file && <button type="reset" disabled={busy} onClick={()=>{setFile(null);setDraftUrl("");setError("")}}>Clear selection</button>}
      <div className={s.cvPublish}><span>Uploading makes this PDF public immediately.</span>
      <button className={s.primary} disabled={busy||!file||!!error}><Upload/> {busy?"Saving…":status.exists?"Replace CV":"Upload CV"}</button></div>
    </form>}
    {message && <p role="status">{message}</p>}
    {error && !locked && <div role="alert">{error} {!error.startsWith("Choose") && <button onClick={()=>{setError("");setRevision(value=>value+1)}}>Retry</button>}</div>}
    </div>
    <section className={s.cvPreview}>
      <div><h2>{draftUrl && !locked ? "Selected PDF" : "Current CV preview"}</h2>
        <a href={preview} target="_blank" rel="noopener noreferrer">Open in new tab</a>
      </div>
      <iframe title="CV preview" src={preview+"#toolbar=0&navpanes=0&view=FitH"} />
    </section>
  </section>;
}
