import {useRefreshKey} from "../useAdminSync";
import {batchLevel,isForBatch,watchBatchLevel} from "./audience";
import {NoticeCard} from "./NoticeCard";
import board from "./techmis.module.css";
import {useSyncExternalStore,useMemo,useCallback,useEffect,useState,useRef} from "react";
import Markdown from "react-markdown";
import {initial,type Config,type Notice,type Source} from "./model";
import s from "../admin.module.css";
import {adminJson,report as showIssue,recovered,type Context} from "../errors/issues";

async function call(action:string,data:object={},options:{anonymous?:boolean;current?:()=>boolean;retry?:()=>void;background?:boolean;techmis?:boolean}={}){
  const {techmis,...rest}=options;
  const ctx:Context={area:action==="login"?"Sign-in":techmis?"Techmis":"Sources",operation:action,
    write:!["list","refresh","test","login"].includes(action),...rest};
  const result=await adminJson("/admin/sources",{method:"POST",headers:{"Content-Type":"application/json","X-PersonalHQ":"1"},body:JSON.stringify({action,...data})},
    {...ctx,...rest,valid:v=>action==="test"?Array.isArray(v.preview):["login","logout"].includes(action)?v.ok===true:Array.isArray(v.sources)});
  if(result?.warning)showIssue({area:"Settings",operation:"Load sources",background:true},"ADM-SVC-001",200);
  else if(result?.sources)recovered({area:"Settings",operation:"Load sources"});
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

function NoticeDetails({n}: {n: Notice}) {
  const stamp = n.createdAt;
  return <details>
    <summary>{n.title} <small>{[n.type, stamp].filter(Boolean).join(" · ")}</small></summary>
    <p>{[n.updatedAt&&"Updated "+n.updatedAt,typeof n.seen==="boolean"&&(n.seen?"Seen":"Unseen"),typeof n.done==="boolean"&&(n.done?"Done":"Open")].filter(Boolean).join(" · ")}</p>
    <Markdown skipHtml disallowedElements={["img"]} components={{a:({href,children})=>href&&/^https?:\/\//i.test(href)?<a href={href} rel="noopener noreferrer" target="_blank">{children}</a>:<span>{children}</span>}}>{n.body}</Markdown>
  </details>;
}

type ReadProps={mark:(id:string,read:boolean)=>void; saving:boolean};

export function InboxCount({items}:{items:Notice[]}){
  const level=useSyncExternalStore(watchBatchLevel,batchLevel,()=>2);
  const count=items.filter(n=>!n.seen&&isForBatch(n,level)).length;
  return <span className={board.count} aria-live="polite">{count>0&&<b aria-label={count+" unread notices"}>{count}</b>}</span>;
}

function TechmisInbox({items,...read}:{items:Notice[]}&ReadProps){
  const [archived,setArchived]=useState(false);
  const level=useSyncExternalStore(watchBatchLevel,batchLevel,()=>2);
  const folders=useMemo(()=>{
    const inbox:Notice[]=[], archive:Notice[]=[];
    for(const item of items)(isForBatch(item,level)?inbox:archive).push(item);
    return [inbox,archive];
  },[items,level]);
  return <>
    <div className={board.folders} role="group" aria-label="Techmis notices">
      {["ICT · 9th batch","Archived"].map((label,i)=>
        <button key={label} type="button" aria-pressed={archived===!!i} onClick={()=>setArchived(!!i)}>
          {label}<span>{folders[i].length}</span>
          {folders[i].some(n=>!n.seen)&&<small className={board.unread}>{folders[i].filter(n=>!n.seen).length} unread</small>}
        </button>)}
    </div>
    <Notices key={String(archived)} items={folders[Number(archived)]} read={read}/>
  </>;
}

function Notices({items,read}:{items:Notice[];read?:ReadProps}){
  const [limit,more]=useState(25);
  const visible = items.slice(0,limit);
  const groups = new Map<string,Notice[]>();
  if (read) {
    for (const notice of visible) {
      const day = noticeDay(notice.createdAt);
      if (!groups.has(day)) groups.set(day, []);
      groups.get(day)!.push(notice);
    }
  }
  if (!items.length) return <p>No notices returned</p>;
  return <div className={s.notices}>
    {read ? [...groups.keys()].sort().reverse().map(day=>(
      <section key={day} className={board.day}>
        <h3>{day ? dateHeading.format(new Date(day)) : "Unknown date"}</h3>
        <div className={board.grid}>{groups.get(day)?.map(n=><NoticeCard key={n.id} notice={n} {...read}/>)}</div>
      </section>
    )) : visible.map(n=><NoticeDetails key={n.id} n={n}/>)}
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
  const refreshKey=useRefreshKey("Sources");
  const revision=useRef(0);
  const signedIn=useRef(false);
  const techmisId=useRef("");
  const writes=useRef(Promise.resolve());
  const run=useCallback(async function requestSources(action:string,id="",value="",background=false):Promise<void>{
    const version=++revision.current;
    report("");busy(old=>[...old,id]);
    try{
      const send=()=>call(action,{id,...(action==="login"?{password:value}:
        action==="read"||action==="unread"?{noticeId:value}:{name:value})},{
          anonymous:action==="list",background:background||action==="list",
          techmis:!!id&&id===techmisId.current,current:()=>action!=="list"||version===revision.current,
          retry:["list","refresh"].includes(action)?()=>void requestSources(action,id):undefined
        });
      const queued=["refresh","read","unread"].includes(action);
      const result=queued?writes.current.then(send):send();
      if(queued)writes.current=result.then(()=>{},()=>{});
      const response=await result;
      if(version!==revision.current){
        if(action!=="list"&&action!=="logout")await requestSources("list");
        return;
      }
      if(!response||action==="logout"){signedIn.current=false;set(null);return}
      signedIn.current=true;
      if(action==="login")return requestSources("list");
      if(response.warning&&action==="list")set(old=>old??response.sources);
      else set(response.sources);
      techmisId.current=response.sources.find((x:Source)=>x.builtin==="tecmis")?.id??"";
      if(action==="refresh"){
        const source=response.sources.find((x:Source)=>x.id===id);
        const ctx:Context={area:source?.builtin?"Techmis":"Sources",operation:"Update notices",background,retry:()=>void requestSources("refresh",id)};
        if(source?.error)showIssue(ctx,"ADM-SVC-001",200);
        else recovered(ctx);
      }
      if(response.warning)report(response.warning);
      if(action==="enable"&&!response.sources.find((s:Source)=>s.id===id)?.builtin)return requestSources("refresh",id);
    }catch(e){report((e as Error).message)}
    finally{busy(old=>old.filter(x=>x!==id))}
  },[]);
  useEffect(()=>{
    const refresh=()=>void run("list");
    const reconnect=()=>{if(!signedIn.current)refresh()};
    queueMicrotask(refresh);
    window.addEventListener("hashchange",refresh);
    window.addEventListener("online",reconnect);
    return ()=>{
      window.removeEventListener("hashchange",refresh);
      window.removeEventListener("online",reconnect);
    };
  },[run,refreshKey]);
  const feed=list?.find(source=>source.enabled&&source.builtin==="tecmis");
  const feedId=feed?.id;
  const updated=feed?.updated;
  useEffect(()=>{
    if(!feedId)return;
    let last=Date.parse(updated||"")||0;
    function poll(){
      if(document.hidden||Date.now()-last<60000)return;
      last=Date.now();
      void run("refresh",feedId,"",true);
    }
    const timer=window.setInterval(poll,60000);
    const start=window.setTimeout(poll,0);
    document.addEventListener("visibilitychange",poll);
    return ()=>{
      window.clearInterval(timer);
      window.clearTimeout(start);
      document.removeEventListener("visibilitychange",poll);
    };
  },[feedId,updated,run]);
  function saved(sources:Source[]){revision.current++;set(sources)}
  return {list,error,working,run,saved};
}

export function Sources({state,settings=false,sourceId}:{state:ReturnType<typeof useSources>;settings?:boolean;sourceId?:string}){
  const {list,error,working,run,saved}=state;
  const [adding,add]=useState(false);
  const [renaming,rename]=useState("");
  const selected=list?.find(x=>x.id===sourceId&&x.enabled);
  return <section className={s.sources}>
    {selected&&<header className={s.bar}><div><h1>{selected.name}</h1><p>{selected.items.length} notices</p></div>
      <button disabled={working.includes(selected.id)} onClick={()=>run("refresh",selected.id)}>Refresh</button></header>}
    {error&&<div role="alert">{error} <button onClick={()=>run("list")}>Reload</button></div>}
    {list===undefined&&!error&&<p>Loading sources…</p>}
    {list===null&&settings&&<form className={s.sourceCard} onSubmit={e=>{e.preventDefault();void run("login","",String(new FormData(e.currentTarget).get("token")))}}>
      <h2>Owner sign-in</h2><label>Owner token<input type="password" required name="token"/></label><button className={s.primary}>Sign in</button>
    </form>}
    {list===null&&!settings&&<p>Sign in through <a href="#settings">Settings</a> to view API notices.</p>}
    {list&&sourceId&&!selected&&<section className={s.sourceCard}><h2>Source disabled or unavailable</h2><a href="#settings">Open Settings</a></section>}
    {list&&settings&&!adding&&<div className={s.bar}><h2>REST APIs</h2><button onClick={()=>run("logout")}>Sign out</button><button className={s.primary} onClick={()=>add(true)}>Add REST API</button></div>}
    {list&&settings&&adding&&<Setup cancel={()=>add(false)} saved={sources=>{saved(sources);add(false)}}/>}
    {list?.filter(x=>settings||(x.enabled&&(!sourceId||x.id===sourceId))).map(x=><section className={sourceId&&x.builtin==="tecmis"?board.board:s.sourceCard} key={x.id}>
      {!sourceId&&<div className={s.bar}>
        <h2>{x.enabled?<a href={"#source/"+x.id}>{x.name}</a>:x.name}</h2>
        {x.enabled&&<button disabled={working.includes(x.id)} onClick={()=>run("refresh",x.id)}>{working.includes(x.id)?"Refreshing…":x.error?"Retry":"Refresh"}</button>}
        {settings&&<>
          <button onClick={()=>rename(x.id)}>Rename</button>
          <button disabled={!x.enabled&&working.includes(x.id)} onClick={()=>run(x.enabled?"disable":"enable",x.id)}>{x.enabled?"Disable":"Enable"}</button>
        </>}
      </div>}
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
      {sourceId&&(x.builtin==="tecmis"?<TechmisInbox items={x.items} saving={working.includes(x.id)} mark={(noticeId,read)=>void run(read?"read":"unread",x.id,noticeId)}/>:<Notices items={x.items}/>)}
      {!sourceId&&!settings&&<a href={"#source/"+x.id}>View all items</a>}
    </section>)}
  </section>
}


