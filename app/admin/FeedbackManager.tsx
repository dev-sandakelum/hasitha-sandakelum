"use client";

import {useEffect,useState} from "react";
import {birthdayId,questions} from "../feedback/birthday";
import s from "./admin.module.css";

type FormInfo={id:string;title:string;closed:boolean;count:number};
type Submission={id:number;rating:number;message:string;received_at:string};

async function request(action:string,fields:object={},signal?:AbortSignal){
  const res=await fetch("/admin/sources",{method:"POST",signal,headers:{"Content-Type":"application/json","x-personalhq":"1"},body:JSON.stringify({action,...fields})});
  if(res.status===401)throw Error("Sign in through Settings to manage feedback.");
  if(!res.ok)throw Error("Could not load or save feedback. Please retry.");
  return res.json();
}

function Answers({id,message}:{id:string;message:string}){
  if(id===birthdayId){
    let values: Record<string, unknown> | null = null;
    try { values = JSON.parse(message); } catch { /* Older responses may contain plain text. */ }
    if (values && typeof values === "object") {
      return <dl>{Object.entries(values).map(([key,value])=>{
        const label=key==="correction"?"Correction":questions[Number(key.slice(1))-1]?.[0]??key;
        return <div key={key}><dt><strong>{label}</strong></dt><dd>{Array.isArray(value)?value.join(", "):String(value)}</dd></div>;
      })}</dl>;
    }
  }
  return <p>{message}</p>;
}

function Responses({id}:{id:string}){
  const [rows,setRows]=useState<Submission[]>([]);
  const [more,setMore]=useState(false);
  const [error,report]=useState("");
  const [busy,wait]=useState(true);
  const [page,load]=useState<{before?:number}>({});
  useEffect(()=>{
    const controller=new AbortController();
    request("feedback-responses",{id,...page},controller.signal).then(result=>{
      if(controller.signal.aborted)return;
      setRows(old=>page.before?[...old,...result.rows]:result.rows);setMore(result.more);
    }).catch(e=>{if(!controller.signal.aborted)report(e.message)}).finally(()=>{if(!controller.signal.aborted)wait(false)});
    return ()=>controller.abort();
  },[id,page]);
  function next(before?:number){report("");wait(true);load({before})}
  return <div className={s.notices}>
    {rows.map(row=><details key={row.id}><summary>{row.rating}/5 · {new Date(row.received_at).toLocaleString()}</summary><Answers id={id} message={row.message}/></details>)}
    {!busy&&!error&&!rows.length&&<p>No responses yet.</p>}
    {busy&&<p role="status">Loading responses…</p>}
    {error?<><p role="alert">{error}</p><button onClick={()=>next(page.before)}>Retry</button></>:more&&!busy&&<button onClick={()=>next(rows.at(-1)?.id)}>Load older responses</button>}
  </div>;
}

export default function FeedbackManager(){
  const [forms,setForms]=useState<FormInfo[]>([]);
  const [error,report]=useState("");
  const [busy,wait]=useState(false);
  const [selected,select]=useState("");
  const [revision,reload]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    request("feedback-list",{},controller.signal).then(data=>{if(!controller.signal.aborted)setForms(data.forms)}).catch(e=>{if(!controller.signal.aborted)report(e.message)});
    return ()=>controller.abort();
  },[revision]);
  async function toggle(form:FormInfo){
    wait(true);report("");
    try{setForms((await request("feedback-state",{id:form.id,closed:!form.closed})).forms)}
    catch(e){report((e as Error).message)}
    finally{wait(false)}
  }
  return <section className={s.sources}><header className={s.bar}><h1>Feedback forms</h1>
    <button disabled={busy} onClick={()=>{report("");reload(revision+1)}}>Refresh</button></header>
    {error&&<p role="alert">{error} <a href="#settings">Settings</a></p>}
    {!forms.length&&!error&&<p>Loading forms…</p>}
    {forms.map(form=><section className={s.sourceCard} key={form.id}>
      <div className={s.bar}><h2>{form.title}</h2><button disabled={busy} onClick={()=>toggle(form)}>{form.closed?"Reopen form":"Close form"}</button></div>
      <p>{form.closed?"Closed":"Accepting feedback"} · {form.count} {form.count===1?"response":"responses"}</p>
      <div className={s.bar}><a href={"/feedback?id="+form.id}>Open public form</a>
        <button aria-expanded={selected===form.id} onClick={()=>select(selected===form.id?"":form.id)}>{selected===form.id?"Hide responses":"View responses"}</button></div>
      {selected===form.id&&<Responses key={revision} id={form.id}/>}
    </section>)}
  </section>;
}

