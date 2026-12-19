"use client";

import {useEffect,useState} from "react";
import {birthdayId,questions} from "../feedback/birthday";
import {forms as publicForms} from "../feedback/forms";
import {ArrowLeft, RefreshCw, Star} from "lucide-react";
import s from "./admin.module.css";

type FormInfo={id:string;title:string;closed:boolean;count:number};
type Submission={id:number;rating:number;message:string;received_at:string};

async function request(action:string,fields:object={},signal?:AbortSignal){
  const res=await fetch("/admin/sources",{method:"POST",signal,headers:{"Content-Type":"application/json","x-personalhq":"1"},body:JSON.stringify({action,...fields})});
  if(res.status===401)throw Error("Sign in through Settings to manage feedback.");
  if(!res.ok)throw Error("Could not load or save feedback. Please retry.");
  return res.json();
}

function survey(id:string,message:string){
  if(id!==birthdayId)return null;
  try{
    const data=JSON.parse(message);
    if(data && typeof data==="object" && typeof data.q1==="string")
      return data as Record<string,unknown>;
  }catch{ /* Earlier submissions used plain text. */ }
  return null;
}

function respondent(id:string,row:Submission){
  const name=survey(id,row.message)?.q15;
  return typeof name==="string" && name.trim()?name:"Anonymous";
}

function Answers({id,row}:{id:string;row:Submission}){
  const data=survey(id,row.message);
  const form=publicForms.find(item=>item.id===id);
  const fields:[string,unknown][] = data
    ? questions.map(([label],index)=>[label,data["q"+(index+1)]])
    : [[form?.question??"Rating",row.rating+"/5"],[form?.prompt??"Message",row.message]];
  if(data?.correction)fields.splice(12,0,["Correction",data.correction]);
  return <dl className={s.answers}>{fields.map(([label,value])=>
    <div key={label}><dt>{label}</dt><dd>{Array.isArray(value)
      ? value.map(item=><span key={String(item)}>{String(item)}</span>)
      : value ? String(value) : <i>Unanswered</i>}</dd></div>
  )}</dl>;
}

function Responses({id}:{id:string}){
  const [selected,select]=useState<number>();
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
  const current=rows.find(row=>row.id===selected)??rows[0];
  return <div className={s.responseGrid}>
    <div className={s.responseList}>
    {rows.map(row=><button key={row.id} aria-pressed={current.id===row.id} onClick={()=>select(row.id)}>
      <strong>{respondent(id,row)}</strong><span><Star/>{row.rating}/5</span>
      <time dateTime={row.received_at}>#{row.id} · {new Date(row.received_at).toLocaleString()}</time>
    </button>)}
    {!busy&&!error&&!rows.length&&<p>No responses yet.</p>}
    {busy&&<p role="status">Loading responses…</p>}
    {error?<><p role="alert">{error} <a href="#settings">Settings</a></p><button onClick={()=>next(page.before)}>Retry</button></>:more&&!busy&&<button onClick={()=>next(rows.at(-1)?.id)}>Load older responses</button>}
    </div>
    {current&&<article className={s.responseDetail}>
      <div aria-live="polite"><h2>{respondent(id,current)}</h2>
      <p>Response #{current.id} · {new Date(current.received_at).toLocaleString()} · {current.rating}/5</p></div>
      <Answers id={id} row={current}/>
    </article>}
  </div>;
}

export default function FeedbackManager({responseForm}:{responseForm:string}){
  const [forms,setForms]=useState<FormInfo[]>([]);
  const [error,report]=useState("");
  const [busy,wait]=useState(false);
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
  const form=forms.find(item=>item.id===responseForm);
  if(responseForm)return <section className={s.responsePage}>
    <a href="#feedback"><ArrowLeft/> Feedback forms</a>
    <header className={s.bar}><div><h1>{form?.title??"Responses"}</h1>
      {form&&<p>{form.count} {form.count===1?"response":"responses"} · Newest first</p>}</div>
      <button onClick={()=>{report("");reload(revision+1)}}><RefreshCw/> Refresh</button>
    </header>
    {error?<p role="alert">{error} <a href="#settings">Settings</a></p>:form?
      <Responses key={form.id+":"+revision} id={form.id}/>:<p>{forms.length?"Form not found.":"Loading responses…"}</p>}
  </section>;
  return <section className={s.sources}><header className={s.bar}><h1>Feedback forms</h1>
    <button disabled={busy} onClick={()=>{report("");reload(revision+1)}}>Refresh</button></header>
    {error&&<p role="alert">{error} <a href="#settings">Settings</a></p>}
    {!forms.length&&!error&&<p>Loading forms…</p>}
    {forms.map(form=><section className={s.sourceCard} key={form.id}>
      <div className={s.bar}><h2>{form.title}</h2><button disabled={busy} onClick={()=>toggle(form)}>{form.closed?"Reopen form":"Close form"}</button></div>
      <p>{form.closed?"Closed":"Accepting feedback"} · {form.count} {form.count===1?"response":"responses"}</p>
      <div className={s.bar}><a href={"/feedback?id="+form.id}>Open public form</a>
        <a className={s.viewResponses} href={"#feedback/"+form.id+"/responses"}>View responses</a></div>
    </section>)}
  </section>;
}

