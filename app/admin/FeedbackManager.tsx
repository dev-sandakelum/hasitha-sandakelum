"use client";

import {useRefreshKey} from "./useAdminSync";
import {useCallback,useEffect,useState,useSyncExternalStore} from "react";
import {birthdayId,questions} from "../feedback/birthday";
import {forms as publicForms} from "../feedback/forms";
import {Archive, ArchiveRestore, ArrowLeft, RefreshCw, Star, Trash2, WifiOff, CircleAlert} from "lucide-react";
import s from "./admin.module.css";
import editor from "./feedbackEditor.module.css";
import FeedbackEditor,{type View} from "./FeedbackEditor";
import type {Answer,Saved} from "../feedback/model";
import type {summarize} from "../feedback/analytics";
import styles from "./analytics.module.css";
import {adminJson} from "./errors/issues";
import {OptionImage} from "../feedback/BirthdayForm";

type FormInfo={id:string;title:string;closed:boolean;count:number;archivedCount:number;published:boolean;changed:boolean};
type Submission={id:number;rating:number|null;message:string;received_at:string;answers?:Answer[];form_version:number|null};

async function request(action:string,fields:object={},signal?:AbortSignal,recover?:()=>void){
  const operation=action.slice("feedback-".length);
  const write=!["list","responses","analytics","edit"].includes(operation);
  return adminJson("/admin/sources",{method:"POST",signal,headers:{"Content-Type":"application/json","x-personalhq":"1"},body:JSON.stringify({action,...fields})},{
    area:"Feedback",operation,write,background:operation==="analytics",
    retry:write?undefined:recover,review:write?recover:undefined,
    valid:v=>{
      switch(operation){
        case "list": return Array.isArray(v.forms);
        case "responses": return Array.isArray(v.rows);
        case "analytics": return Array.isArray(v.questions);
        case "archive": return typeof v.archived==="boolean";
        case "delete": return typeof v.deleted==="number";
        case "state": return typeof v.closed==="boolean";
        default: return !!v.draft;
      }
    }
  });
}

function subscribeConnection(change:()=>void){
  window.addEventListener("online",change);
  window.addEventListener("offline",change);
  return ()=>{
    window.removeEventListener("online",change);
    window.removeEventListener("offline",change);
  };
}

function FeedbackNotice({offline,error,retry}:{offline:boolean;error:string;retry:()=>void}){
  const Icon=offline?WifiOff:CircleAlert;
  return <div className={s.connectionNotice} role="status">
    <Icon aria-hidden="true"/>
    <div><strong>{offline?"You’re offline":"Feedback request failed"}</strong>
      <p>{offline?"Feedback will refresh when you reconnect.":error}</p></div>
    {!offline&&<button type="button" onClick={retry}><RefreshCw/>Retry</button>}
  </div>;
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
  const name=id===birthdayId&&row.answers?row.answers.find(a=>a.id==="q15")?.value:survey(id,row.message)?.q15;
  return typeof name==="string" && name.trim()?name:"Anonymous";
}

function Answers({id,row}:{id:string;row:Submission}){
  const data=survey(id,row.message);
  const form=publicForms.find(item=>item.id===id);
  const fields:[string,unknown][] = row.answers ? row.answers.map(a=>[a.label,a.value]) : data
    ? questions.map(([label],index)=>[label,data["q"+(index+1)]])
    : [[form?.question??"Rating",row.rating+"/5"],[form?.prompt??"Message",row.message]];
  if(data?.correction)fields.splice(12,0,["Correction",data.correction]);
  return <dl className={s.answers}>{fields.map(([label,value],index)=>
    <div key={index}><dt>{label}</dt><dd>{Array.isArray(value)
      ? value.map(item=><span key={String(item)}>{String(item)}</span>)
      : value ? String(value) : <i>Unanswered</i>}</dd></div>
  )}</dl>;
}

function Analytics({id,onCount}:{id:string;onCount:(count:number)=>void}){
  const [data,setData]=useState<ReturnType<typeof summarize>>();
  const [error,report]=useState("");
  useEffect(()=>{
    const controller=new AbortController();
    let timer:number;
    let pending=false;
    async function update(){
      if(pending || document.hidden)return;
      window.clearTimeout(timer);
      pending=true;
      try{
        const result=await request("feedback-analytics",{id},controller.signal,update);
        if(controller.signal.aborted)return;
        setData(result);
        onCount(result.count);
        report("");
      }catch(e){
        if(!controller.signal.aborted)report(e instanceof Error?e.message:"Refresh failed.");
      }finally{
        pending=false;
        if(!controller.signal.aborted)timer=window.setTimeout(update,10000);
      }
    }
    update();
    document.addEventListener("visibilitychange",update);
    return ()=>{
      controller.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange",update);
    };
  },[id,onCount]);
  return <section className={styles.analytics} aria-label="Inbox analytics">
    {error&&<p role="alert">{error} Retrying automatically.</p>}
    {!data&&!error&&<p role="status">Calculating results…</p>}
    {data&&<>
      <div className={styles.summary}>
        <div>Inbox responses<strong>{data.count}</strong><small>Archived responses excluded</small></div>
        <div>Last 24 hours<strong>{data.recent}</strong><small>New responses</small></div>
        <div className={styles.freshness}><span className={styles.liveDot}/>Updated {new Date(data.updated).toLocaleTimeString()}<br/>Refreshes every 10 seconds</div>
      </div>
      {!data.count?<p>Results will appear when someone submits feedback.</p>:
        <div className={styles.grid}>{data.questions.map(q=>
          <article key={q.id} className={q.type==="Picture choice"?styles.pictureQuestion:undefined}>
            <span className={styles.kind}>{q.type}</span>
            <h3>{q.title}</h3>
            <p>{q.answered} of {data.count} answered · {Math.round(100*q.answered/data.count)}% participation{q.type==="Multiple choice"?" · Multiple selections allowed":""}</p>
            {q.average!==null&&<div className={styles.rating}><Star size={22} aria-hidden="true"/><strong>{q.average.toFixed(2)} <small>/ 5</small></strong><span>Average rating</span></div>}
            {!q.answered&&<p>No answers yet.</p>}
            {q.answered>0&&!q.bars.length&&<p>Read written answers in the response list.</p>}
            <div className={q.type==="Picture choice"?styles.imageResults:undefined}>{q.answered>0&&q.bars.map(({label,count,image,alt})=>{
              const percent=Math.round(100*count/q.answered);
              const leading=q.average===null&&count>0&&count===q.bars[0]?.count;
              return <div key={label} className={`${styles.result} ${leading?styles.leading:""}`}>
                {image&&<div className={styles.optionImage}><OptionImage id={id} option={{id:label,label,image,alt}}/></div>}
                <span>{label}{q.average!==null?" / 5":""}</span>
                <b>{count} · {percent}%</b>
                <div className={styles.track} aria-hidden="true"><i style={{width:percent+"%"}}/></div>
                {leading&&<small className={styles.topChoice}>Top choice{q.bars.filter(b=>b.count===count).length>1?" · tied":""}</small>}
              </div>;
            })}</div>
          </article>
        )}</div>}
    </>}
  </section>;
}

function Responses({form,refresh,revision,onCount}:{form:FormInfo;refresh:()=>void;revision:number;onCount:(count:number)=>void}){
  const [analytics,showAnalytics]=useState(false);
  const [archived,showArchive]=useState(false);
  const [moving,setMoving]=useState(false);
  const [message,setMessage]=useState("");
  async function move(responseId:number){
    setMoving(true);
    setMessage("");
    try{
      await request("feedback-archive",{id:form.id,responseId,archived:!archived},undefined,refresh);
      setMessage("Response #"+responseId+(archived?" restored.":" archived."));
      refresh();
    }catch{
      setMessage("Could not confirm the change. Refresh and retry.");
    }finally{setMoving(false)}
  }
  async function remove(responseId:number){
    if(!window.confirm("Permanently delete response #"+responseId+"? This cannot be undone."))return;
    setMoving(true);
    setMessage("");
    try{
      await request("feedback-delete",{id:form.id,responseId},undefined,refresh);
      setMessage("Response #"+responseId+" deleted.");
      refresh();
    }catch{
      setMessage("Could not delete the response. Refresh and retry.");
    }finally{setMoving(false)}
  }
  return <>
    <div className={s.archiveTabs} role="group" aria-label="Response status">
      <button disabled={moving} aria-pressed={!analytics&&!archived} onClick={()=>{showAnalytics(false);showArchive(false)}}>Inbox ({form.count})</button>
      <button disabled={moving} aria-pressed={analytics} onClick={()=>showAnalytics(true)}>Analytics</button>
      <button disabled={moving} aria-pressed={!analytics&&archived} onClick={()=>{showAnalytics(false);showArchive(true)}}><Archive/> Archived ({form.archivedCount})</button>
      <span role="status">{message}</span>
    </div>
    {analytics?<Analytics key={revision} id={form.id} onCount={onCount}/>:
    <ResponseList key={archived+":"+revision} id={form.id} archived={archived} move={move} remove={remove} moving={moving}/>}
  </>;
}

function ResponseList({id,archived,move,remove,moving}:{id:string;archived:boolean;move:(id:number)=>void;remove:(id:number)=>void;moving:boolean}){
  const [selected,select]=useState<number>();
  const [rows,setRows]=useState<Submission[]>([]);
  const [more,setMore]=useState(false);
  const [error,report]=useState("");
  const [busy,wait]=useState(true);
  const revision=useRefreshKey("Feedback");
  const [page,load]=useState<{revision:number;before?:number}>({revision});
  useEffect(()=>{
    const controller=new AbortController();
    const before=page.revision===revision?page.before:undefined;
    request("feedback-responses",{id,archived,before},controller.signal,()=>{report("");wait(true);load({revision,before})}).then(result=>{
      if(controller.signal.aborted)return;
      setRows(old=>before?[...old,...result.rows]:result.rows);setMore(result.more);report("");
    }).catch(e=>{if(!controller.signal.aborted)report(e.message)}).finally(()=>{if(!controller.signal.aborted)wait(false)});
    return ()=>controller.abort();
  },[id,page,archived,revision]);
  function next(before?:number){report("");wait(true);load({revision,before})}
  const current=rows.find(row=>row.id===selected)??rows[0];
  return <div className={s.responseGrid}>
    <div className={s.responseList}>
    {rows.map(row=><button key={row.id} aria-pressed={current.id===row.id} onClick={()=>select(row.id)}>
      <strong>{respondent(id,row)}</strong>{row.rating&&<span><Star/>{row.rating}/5</span>}
      <time dateTime={row.received_at}>#{row.id} · {new Date(row.received_at).toLocaleString()}</time>
    </button>)}
    {!busy&&!error&&!rows.length&&<p>{archived?"No archived responses.":"Inbox is empty."}</p>}
    {busy&&<p role="status">Loading responses…</p>}
    {error?<FeedbackNotice offline={!navigator.onLine} error={error} retry={()=>next(page.revision===revision?page.before:undefined)}/>:more&&!busy&&<button onClick={()=>next(rows.at(-1)?.id)}>Load older responses</button>}
    </div>
    {current&&<article className={s.responseDetail}>
      <div aria-live="polite"><div className={s.bar}><h2>{respondent(id,current)}</h2>
        <button disabled={moving||busy} onClick={()=>move(current.id)}>
          {archived?<><ArchiveRestore/>Restore</>:<><Archive/>Archive</>}
        </button>
        <button className={s.danger} disabled={moving||busy} onClick={()=>remove(current.id)}>
          <Trash2/>Delete
        </button>
      </div>
      <p>Response #{current.id} · {new Date(current.received_at).toLocaleString()}{current.rating&&" · "+current.rating+"/5"}{current.form_version!=null&&" · Version "+current.form_version}</p></div>
      <Answers id={id} row={current}/>
    </article>}
  </div>;
}

export default function FeedbackManager({responseForm}:{responseForm:string}){
  const [editing,edit]=useState<{form:Saved;start:View}|null>(null);
  const [notice,notify]=useState("");
  const [forms,setForms]=useState<FormInfo[]>([]);
  const [error,report]=useState("");
  const [busy,wait]=useState(false);
  const [revision,reload]=useState(0);
  const online=useSyncExternalStore(subscribeConnection,()=>navigator.onLine,()=>true);
  const refresh=()=>{report("");reload(v=>v+1)};
  const changes=useRefreshKey("Feedback");
  const paused=!!editing||busy;
  useEffect(()=>{
    if(paused)return;
    const controller=new AbortController();
    request("feedback-list",{},controller.signal,()=>{report("");reload(v=>v+1)}).then(data=>{if(!controller.signal.aborted){setForms(data.forms);report("")}}).catch(e=>{if(!controller.signal.aborted)report(e.message)});
    return ()=>controller.abort();
  },[revision,changes,paused]);
  async function toggle(form:FormInfo){
    wait(true);report("");
    try{
      const result=await request("feedback-state",{id:form.id,closed:!form.closed});
      setForms(list=>list.map(f=>f.id===form.id?{...f,closed:result.closed}:f));
    }
    catch(e){report((e as Error).message)}
    finally{wait(false)}
  }
  async function open(start:View,id?:string){
    wait(true);report("");notify("");
    try{
      const form:Saved=id?await request("feedback-edit",{id}):{
        id:crypto.randomUUID(),revision:-1,published:false,draft:{title:"",intro:"",time:"",source:""}
      };
      edit({form,start});
    }catch(e){report((e as Error).message)}
    finally{wait(false)}
  }
  const onCount=useCallback((count:number)=>{
    setForms(items=>items.map(item=>item.id===responseForm?{...item,count}:item));
  },[responseForm]);
  if(editing)return <FeedbackEditor initial={editing.form} start={editing.start}
    close={()=>{edit(null);reload(v=>v+1)}}
    save={(action,form)=>request(action,{form,id:form.id})}/>;
  const form=forms.find(item=>item.id===responseForm);
  if(responseForm)return <section className={s.responsePage}>
    <a href="#feedback"><ArrowLeft/> Feedback forms</a>
    <header className={s.bar}><div><h1>{form?.title??"Responses"}</h1>
      {form&&<p>{form.count+form.archivedCount} total · Newest first</p>}</div>
      <button onClick={()=>{report("");reload(revision+1)}}><RefreshCw/> Refresh</button>
    </header>
    {(!online||error)&&<FeedbackNotice offline={!online} error={error} retry={refresh}/>}
    {online&&!error&&(form?
      <Responses key={form.id} form={form} onCount={onCount} refresh={()=>reload(v=>v+1)} revision={revision}/>:<p>{forms.length?"Form not found.":"Loading responses…"}</p>)}
  </section>;
  return <section className={s.sources}><header className={s.bar}><div><h1>Feedback forms</h1><p>{forms.length} forms · {forms.filter(f=>f.published).length} published</p></div>
    <button disabled={busy} onClick={()=>{report("");reload(revision+1)}}>Refresh</button>
    <button className={s.primary} disabled={busy||!forms.length} onClick={()=>open("Details")}>+ New form</button></header>
    {notice&&<p role="status">{notice}</p>}
    {(!online||error)&&<FeedbackNotice offline={!online} error={error} retry={refresh}/>}
    {online&&!forms.length&&!error&&<p>Loading forms…</p>}
    {forms.map(form=><section className={s.sourceCard} key={form.id}>
      <div className={s.bar}><h2>{form.title}</h2>{form.published&&<button disabled={busy} onClick={()=>toggle(form)}>{form.closed?"Reopen form":"Close form"}</button>}</div>
      <p>{form.published?(form.closed?"Closed":"Accepting feedback"):"Draft"}{form.published&&form.changed&&" · Unpublished changes"} · {form.count} in inbox · {form.archivedCount} archived</p>
      <div className={editor.actions}>
        <button disabled={busy} onClick={()=>open("Editor",form.id)}>Edit</button>
        <button disabled={busy} onClick={()=>open("Preview",form.id)}>Preview</button>
        {form.published&&<>
          <a href={"/feedback?id="+form.id}>Open public form</a>
          <button onClick={async()=>{
            const link=location.origin+"/feedback?id="+form.id;
            try{await navigator.clipboard.writeText(link);notify("Link copied for "+form.title)}
            catch{notify(link)}
          }}>Copy link</button>
        </>}
        <a className={s.viewResponses} href={"#feedback/"+form.id+"/responses"}>View responses</a></div>
    </section>)}
  </section>;
}

