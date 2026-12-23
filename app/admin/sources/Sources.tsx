import {useCallback,useEffect,useState,useRef} from "react";
import Markdown from "react-markdown";
import {initial,type Config,type Notice,type Source} from "./model";
import s from "../admin.module.css";

async function call(action:string,data:object={}){
  const response=await fetch("/admin/sources",{method:"POST",headers:{"Content-Type":"application/json","X-PersonalHQ":"1"},body:JSON.stringify({action,...data})});
  const result=await response.json();
  if(response.status===401&&action!=="login")return null;
  if(!response.ok)throw Error(result.error||"Request failed");
  return result;
}

const dateHeading = new Intl.DateTimeFormat("en-US", {
  weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
});

// Preserve the calendar day supplied by TECMIS, even for timestamps without an offset.
function noticeDay(timestamp: string) {
  const day = timestamp.match(/^\d{4}-\d{2}-\d{2}(?=[T ]|$)/)?.[0];
  if (!day) return "";
  const date = new Date(day);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(day) ? day : "";
}

function NoticeDetails({n, grouped}: {n: Notice; grouped: boolean}) {
  const stamp = grouped ? n.createdAt.slice(11) : n.createdAt;
  return <details>
    <summary>{n.title} <small>{[n.type, stamp].filter(Boolean).join(" · ")}</small></summary>
    <p>{[n.updatedAt&&"Updated "+n.updatedAt,typeof n.seen==="boolean"&&(n.seen?"Seen":"Unseen"),typeof n.done==="boolean"&&(n.done?"Done":"Open")].filter(Boolean).join(" · ")}</p>
    <Markdown skipHtml disallowedElements={["img"]} components={{a:({href,children})=>href&&/^https?:\/\//i.test(href)?<a href={href} rel="noopener noreferrer" target="_blank">{children}</a>:<span>{children}</span>}}>{n.body}</Markdown>
  </details>;
}

function Notices({items, groupByDate=false}:{items:Notice[]; groupByDate?:boolean}){
  const [limit,more]=useState(25);
  const visible = items.slice(0,limit);
  const groups = new Map<string,Notice[]>();
  if (groupByDate) {
    for (const notice of visible) {
      const day = noticeDay(notice.createdAt);
      if (!groups.has(day)) groups.set(day, []);
      groups.get(day)!.push(notice);
    }
  }
  if (!items.length) return <p>No notices returned</p>;
  return <div className={s.notices}>
    {groupByDate ? [...groups.keys()].sort().reverse().map(day=>(
      <section key={day} className={s.noticeDay}>
        <h3>{day ? dateHeading.format(new Date(day)) : "Unknown date"}</h3>
        {groups.get(day)?.map(n=><NoticeDetails key={n.id} n={n} grouped={!!day}/>)}
      </section>
    )) : visible.map(n=><NoticeDetails key={n.id} n={n} grouped={false}/>)}
    {limit<items.length&&<button onClick={()=>more(limit+25)}>Show more ({items.length-limit} remaining)</button>}
  </div>;
}

function Setup({cancel,saved}:{cancel:()=>void;saved:(sources:Source[])=>void}){
  const [config,set]=useState(initial);
  const [test,preview]=useState<{proof:string;count:number;preview:Notice[]}>();
  const [busy,wait]=useState(false);
  const [error,report]=useState("");
  const [confirmed,confirm]=useState(false);
  function change(next:Config){set(next);preview(undefined);confirm(false);report("")}
  return <form className={s.sourceCard} autoComplete="off" onSubmit={async e=>{
    e.preventDefault();wait(true);report("");
    try{
      const result=await call(test?"save":"test",{config,proof:test?.proof});
      if(!result)throw Error("Session expired. Sign in again in another tab, then retry.");
      if(test)saved(result.sources);else preview(result);
    }catch(e){report((e as Error).message)}finally{wait(false)}
  }}>
    <h2>Add REST API</h2>
    <fieldset disabled={busy}>
      <label>Source name<input required maxLength={100} value={config.name} onChange={e=>change({...config,name:e.target.value})}/></label>
      <label>Method<select><option>GET</option></select></label>
      <label>HTTPS endpoint<input type="url" required placeholder="https://example.org/notices" value={config.endpoint} onChange={e=>change({...config,endpoint:e.target.value})}/></label>
      <label>Query parameters (optional)<input type="password" autoComplete="new-password" placeholder="key=value&limit=20" value={config.params} onChange={e=>change({...config,params:e.target.value})}/></label>
      <label>Authorization (optional)<input type="password" autoComplete="new-password" placeholder="Bearer …" value={config.auth} onChange={e=>change({...config,auth:e.target.value})}/></label>
      <h3>Response fields</h3>
      <div className={s.fields}>{Object.entries(config.fields).map(([k,v])=><label key={k}>{k}<input required value={v} onChange={e=>change({...config,fields:{...config.fields,[k]:e.target.value}})}/></label>)}</div>
    </fieldset>
    {test&&<><h3>Preview · {test.count} items</h3><Notices items={test.preview}/><div><label><input type="checkbox" checked={confirmed} onChange={e=>confirm(e.target.checked)}/> Confirm this mapping</label></div></>}
    {error&&<p role="alert">{error}</p>}
    <div className={s.bar}><button type="button" disabled={busy} onClick={cancel}>Cancel</button>
    <button className={s.primary} disabled={busy||!!test&&!confirmed}>{busy?"Connecting…":error?"Retry":test?"Save source":"Test connection"}</button></div>
  </form>
}


export function useSources(){
  const [list,set]=useState<Source[]|null>();
  const [error,report]=useState("");
  const [working,busy]=useState<string[]>([]);
  const revision=useRef(0);
  const run=useCallback(async function requestSources(action:string,id="",value=""):Promise<void>{
    const version=++revision.current;
    report("");busy(old=>[...old,id]);
    try{
      const response=await call(action,{id,...(action==="login"?{password:value}:{name:value})});
      if(version!==revision.current){
        if(action!=="list"&&action!=="logout")await requestSources("list");
        return;
      }
      if(!response||action==="logout"){set(null);return}
      if(action==="login")return requestSources("list");
      set(response.sources);
      if(response.warning)report(response.warning);
      if(action==="enable"&&!response.sources.find((s:Source)=>s.id===id)?.builtin)return requestSources("refresh",id);
    }catch(e){report((e as Error).message)}
    finally{busy(old=>old.filter(x=>x!==id))}
  },[]);
  useEffect(()=>{
    const refresh=()=>void run("list");
    queueMicrotask(refresh);
    window.addEventListener("focus",refresh);
    window.addEventListener("hashchange",refresh);
    return ()=>{window.removeEventListener("focus",refresh);window.removeEventListener("hashchange",refresh)};
  },[run]);
  function saved(sources:Source[]){revision.current++;set(sources)}
  return {list,error,working,run,saved};
}

export function Sources({state,settings=false,sourceId}:{state:ReturnType<typeof useSources>;settings?:boolean;sourceId?:string}){
  const {list,error,working,run,saved}=state;
  const [adding,add]=useState(false);
  const [renaming,rename]=useState("");
  const selected=list?.find(x=>x.id===sourceId&&x.enabled);
  return <section className={s.sources}>
    {error&&<div role="alert">{error} <button onClick={()=>run("list")}>Reload</button></div>}
    {list===undefined&&!error&&<p>Loading sources…</p>}
    {list===null&&settings&&<form className={s.sourceCard} onSubmit={e=>{e.preventDefault();void run("login","",String(new FormData(e.currentTarget).get("token")))}}>
      <h2>Owner sign-in</h2><label>Owner token<input type="password" required name="token"/></label><button className={s.primary}>Sign in</button>
    </form>}
    {list===null&&!settings&&<p>Sign in through <a href="#settings">Settings</a> to view API notices.</p>}
    {list&&sourceId&&!selected&&<section className={s.sourceCard}><h2>Source disabled or unavailable</h2><a href="#settings">Open Settings</a></section>}
    {list&&settings&&!adding&&<div className={s.bar}><h2>REST APIs</h2><button onClick={()=>run("logout")}>Sign out</button><button className={s.primary} onClick={()=>add(true)}>Add REST API</button></div>}
    {list&&settings&&adding&&<Setup cancel={()=>add(false)} saved={sources=>{saved(sources);add(false)}}/>}
    {list?.filter(x=>settings||(x.enabled&&(!sourceId||x.id===sourceId))).map(x=><section className={s.sourceCard} key={x.id}>
      <div className={s.bar}>
        {sourceId?<h1>{x.name}</h1>:<h2>{x.enabled?<a href={"#source/"+x.id}>{x.name}</a>:x.name}</h2>}
        {x.enabled&&<button disabled={working.includes(x.id)} onClick={()=>run("refresh",x.id)}>{working.includes(x.id)?"Refreshing…":x.error?"Retry":"Refresh"}</button>}
        {settings&&<>
          <button onClick={()=>rename(x.id)}>Rename</button>
          <button disabled={!x.enabled&&working.includes(x.id)} onClick={()=>run(x.enabled?"disable":"enable",x.id)}>{x.enabled?"Disable":"Enable"}</button>
        </>}
      </div>
      {settings&&renaming===x.id&&<form onSubmit={e=>{
        e.preventDefault();
        void run("rename",x.id,String(new FormData(e.currentTarget).get("name")));
        rename("");
      }}>
        <label>Source name<input name="name" required maxLength={100} defaultValue={x.name}/></label>
        <div className={s.bar}><button type="button" onClick={()=>rename("")}>Cancel</button><button>Save name</button></div>
      </form>}
      <p>{settings&&x.protected&&"Credentials •••••• · "}{x.enabled?x.items.length+" items · Updated "+new Date(x.updated).toLocaleString():"Disabled"}</p>
      {x.enabled&&x.error&&<p role="alert">Stale data · {x.error}</p>}
      {sourceId&&<Notices items={x.items} groupByDate={x.builtin==="tecmis"}/>}
      {!sourceId&&!settings&&<a href={"#source/"+x.id}>View all items</a>}
    </section>)}
  </section>
}


