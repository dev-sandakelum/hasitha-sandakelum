"use client";

import { useAdminSync, useRefreshKey } from "./useAdminSync";
import { useEffect,useState,useRef } from "react";
import {adminJson,AdminFailure,report} from "./errors/issues";
import FeedbackManager from "./FeedbackManager";
import LinkManager from "./LinkManager";
import BlogManager from "./BlogManager";
import MemoryManager from "./memories/MemoryManager";
import ProjectManager from "./projects/ProjectManager";
import Accounts from "./accounts/Accounts";
import {Network} from "lucide-react";
import {FolderKanban} from "lucide-react";
import CvManager from "./CvManager";
import AppManagement, { apps } from "./bd4/AppManagement";
import { LayoutGrid, Menu, X, ArrowUpRight, ChevronDown } from "lucide-react";
import Image from "next/image";
import { InboxCount, Sources, useSources } from "./sources/Sources";
import { BookOpen, Images, Link2, MessageSquare, Rss, Settings, House, ClipboardCheck, Plus, Search, Funnel, ArrowUpDown, FileText } from "lucide-react";
import { TaskForm, TaskRow } from "./components";
import Assistant from "./assistant/Assistant";
import { categories, iso, pretty, type Task, type Category } from "./tasks";
import s from "./admin.module.css";

const key="personalhq.tasks.v1";
const managers = [
  { name: "Feedback", icon: MessageSquare, page: FeedbackManager },
  { name: "Blogs", icon: BookOpen, page: BlogManager },
  { name: "Projects", icon: FolderKanban, page: ProjectManager },
  { name: "Memories", icon: Images, page: MemoryManager },
  { name: "Links", icon: Link2, page: LinkManager },
  { name: "CV", icon: FileText, page: CvManager },
];
const sections = ["Home", ...managers.map(item => item.name), "Settings"];
const sectionHash=(name:string)=>name.toLowerCase();
async function taskRequest(action:string,data:object={},retry?:()=>void){
  const read=action==="tasks-list";
  return adminJson("/admin/sources",{method:"POST",headers:{"Content-Type":"application/json","X-PersonalHQ":"1"},body:JSON.stringify({action,...data})},
    {area:"To-do",operation:action.slice(6),background:read,write:!read,retry,valid:read?Array.isArray:v=>v.ok===true});
}
export default function AdminPage(){
  const sources=useSources();
  if (!sources.list) {
    return <div className={s.shell}>
      <main className={s.login}>
        <div className={s.loginCard}>
          <ClipboardCheck aria-hidden="true"/>
          <h1>PersonalHQ</h1>
          <p>Sign in to access your admin workspace.</p>
          <Sources state={sources} settings/>
        </div>
      </main>
    </div>;
  }
  return <AdminWorkspace sources={sources}/>;
}

function AdminWorkspace({sources}:{sources:ReturnType<typeof useSources>}){
  const [menu,setMenu]=useState(false);
  const [expanded,setExpanded]=useState(false);
  useAdminSync();
  const taskRevision=useRefreshKey("To-do");
  const [reload,refreshTasks]=useState(0);
  const [loaded,setLoaded]=useState(false);
  const [legacy,setLegacy]=useState<Task[]>([]);
  const [importing,setImporting]=useState(false);
  const taskGeneration=useRef(0);
  const [tasks,setTasks]=useState<Task[]>([]);
  const [today,setToday]=useState("");
  const [filters,setFilters]=useState(false);
  const [view,setView]=useState("All Tasks");
  const [responseForm,setResponseForm]=useState("");
  const [query,search]=useState("");
  const [hidden,hide]=useState<Category[]>([]);
  const [reverse,sort]=useState(false);
  const [focus,select]=useState("");
  const [draft,edit]=useState<Task|null|undefined>();
  const [failed,retry]=useState<{id:string;task?:Task;before?:Task}>();
  const [offline,setOffline]=useState(false);

  useEffect(()=>{
    const version=++taskGeneration.current;
    let active=true;
    const current=()=>active&&version===taskGeneration.current;
    async function refresh(){
      if(!current())return;
      setToday(iso(new Date()));
      try{
        const rows=await taskRequest("tasks-list",{},()=>refreshTasks(n=>n+1));
        if(current()){setTasks(rows);setOffline(false);setLoaded(true)}
      }catch{if(current())setOffline(true)}
    }
    queueMicrotask(refresh);
    return ()=>{active=false};
  },[taskRevision,reload]);

  useEffect(()=>{
    // Old browser data is never an automatic source of writes on refresh.
    // A stale copy on another device could otherwise resurrect deleted tasks.
    let active=true;
    queueMicrotask(()=>{
      if(!active)return;
      try{
        const raw=localStorage.getItem(key);
        if(!raw)return;
        const rows:Task[]=JSON.parse(raw);
        if(Array.isArray(rows))setLegacy(rows);
      }catch{ /* Optional legacy storage can be blocked or corrupt. */ }
    });
    return ()=>{active=false};
  },[]);

  async function importLegacy(){
    setImporting(true);
    try{
      for(const task of legacy)await taskRequest("tasks-import",{id:task.id,task});
      if(localStorage.getItem(key)===JSON.stringify(legacy))localStorage.removeItem(key);
      setLegacy([]);
    }catch(e){
      if(!(e instanceof AdminFailure))report({area:"To-do",operation:"Local tasks",background:true},"ADM-UNK-001");
    }finally{
      setImporting(false);
      refreshTasks(n=>n+1);
    }
  }

  useEffect(()=>{
    function route(){
      const hash=location.hash.slice(1);
      if(hash!=="feedback"&&!window.dispatchEvent(new Event("feedback-leave",{cancelable:true}))){
        history.replaceState(null,"","#feedback");
        return;
      }
      const responses=hash.match(/^feedback\/([\w-]+)\/responses$/);
      setResponseForm(responses?.[1]??"");
      if(/^accounts(?:\/settings|\/group\/[\w-]+)?$/.test(hash)){
        setExpanded(false);setView(hash);return;
      }
      if(hash==="apps"||apps.some(a=>a.path===hash)){
        setExpanded(true);setView(hash);return;
      }
      if(responses){setView("Feedback");return}
      setView(hash.startsWith("source/") ? hash : sections.find(name => sectionHash(name) === hash) ?? "All Tasks");
      search("");select("");setFilters(false);
    }
    queueMicrotask(route);
    window.addEventListener("hashchange",route);
    return ()=>window.removeEventListener("hashchange",route);
  },[]);
  if(!today)return null;
  const sourceId=view.startsWith("source/")?view.slice(7):"";
  const settings=view==="Settings";
  const home=view==="Home";
  const accounts=view.startsWith("accounts");
  const inApps=view==="apps"||view.startsWith("apps/");
  const Manager = managers.find(item => item.name === view)?.page;
  const pending=tasks.filter(t=>t.status==="Pending");
  const rows=(home?pending:tasks).filter(t=>{
    if(home)return true;
    if(hidden.includes(t.category)||!(t.title+" "+t.notes).toLowerCase().includes(query.trim().toLowerCase()))return false;
    switch(view){
      case "Today":return t.date===today;
      case "Upcoming":return t.date>today&&t.status==="Pending";
      case "Completed":return t.status==="Completed";
      case "Unscheduled":return !t.date;
      default:return true;
    }
  }).sort((a,b)=>(reverse?-1:1)*((a.date||"z")+a.start).localeCompare((b.date||"z")+b.start));
  function navigate(v:string){
    if(v!=="Feedback"&&!window.dispatchEvent(new Event("feedback-leave",{cancelable:true})))return;
    setResponseForm("");
    const hash=sections.includes(v) ? sectionHash(v) : v.startsWith("source/") ? v : "tasks";
    if(location.hash!=="#"+hash)history.pushState(null,"","#"+hash);
    setView(v);search("");select("");setFilters(false);
  }
  function open(t:Task){
    navigate("All Tasks");
    hide(hidden.filter(c=>c!==t.category));select(t.id);
  }
  async function write(id:string,task?:Task,before?:Task){
    try{
      await taskRequest(task?"tasks-save":"tasks-delete",{id,task,before});
      taskGeneration.current++;
      refreshTasks(n=>n+1);
      setTasks(old=>task?[task,...old.filter(t=>t.id!==id)]:old.filter(t=>t.id!==id));retry(undefined);
      if(draft!==undefined&&task){edit(undefined);open(task)}
      if(!task)select("");
    }catch{retry({id,task,before});refreshTasks(n=>n+1)}
  }
  function toggle(t:Task){
    write(t.id,{...t,status:t.status==="Pending"?"Completed":"Pending"},t);
  }
  const error=failed?"Check the saved task before trying again.":"";
  return <div className={s.shell}>
    <div className={s.mobileBar}><button aria-label="Toggle navigation" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button> PersonalHQ</div>
    <aside className={s.sidebar} data-open={menu} onClick={event=>{if((event.target as Element).closest("button,a"))setMenu(false)}}>
      <strong><LayoutGrid/>PersonalHQ</strong>
      <a className={s.profile} href="/" target="_blank" rel="noopener noreferrer"><Image src="/flow-portrait.png" width={24} height={24} alt=""/>Hasitha Sandakelum<ArrowUpRight/></a>
      <small>Workspace</small>
      <button aria-pressed={home} onClick={()=>navigate("Home")}><House/>Home <span>{pending.length}</span></button>
      <button aria-pressed={!accounts&&!inApps&&!home&&!settings&&!sourceId&&!Manager} onClick={()=>navigate("All Tasks")}><ClipboardCheck/>To-do</button>
      <a href="#accounts" aria-current={accounts?"page":undefined}><Network/>Accounts</a>
      <small>Portfolio</small>
      {managers.map(({ name, icon: Icon }) => (
        <button key={name} aria-pressed={view === name} onClick={() => navigate(name)}><Icon/>{name}</button>
      ))}
      <small>Applications</small>
      <div className={s.appMenu}>
        <a href="#apps" aria-current={view==="apps"?"page":undefined} onClick={()=>setExpanded(true)}><LayoutGrid/>App management</a>
        <button aria-label="Toggle applications" aria-controls="app-links" aria-expanded={expanded} onClick={e=>{e.stopPropagation();setExpanded(!expanded)}}><ChevronDown/></button>
        <div id="app-links" className={s.appLinks} inert={!expanded}>
          <div>{apps.map(a=><a key={a.path} href={"#"+a.path} aria-current={view===a.path?"page":undefined}>{a.name}</a>)}</div>
        </div>
      </div>
      {sources.list?.filter(x=>x.enabled).map(x=><a key={x.id} href={"#source/"+x.id} aria-current={sourceId===x.id?"page":undefined}><Rss/>{x.name}{x.builtin==="tecmis"&&<InboxCount items={x.items}/>}</a>)}
      <button aria-pressed={settings} onClick={()=>navigate("Settings")}><Settings/>Settings</button>
    </aside>
    <main>{accounts?<Accounts view={view}/>:inApps?<AppManagement key={view} path={view}/>:Manager?<Manager responseForm={responseForm}/>:sourceId?<Sources key={sourceId} state={sources} sourceId={sourceId}/>:settings?<><header><div><h1>Settings</h1><p>Workspace access and REST APIs</p></div></header><Sources state={sources} settings/></>:<>
      <header className={s.bar}><div><h1>{home?"Home":"To-do"}</h1><p>{pending.length} pending · {tasks.length-pending.length} completed</p></div><button className={s.primary} onClick={()=>edit(null)}><Plus/>Add task</button></header>
      {offline&&<p role="alert">Tasks may be out of date. <button onClick={()=>refreshTasks(n=>n+1)}>Refresh tasks</button></p>}
      {loaded&&legacy.length>0&&<p>Older tasks found on this device. Importing may restore deleted tasks. <button disabled={importing||offline} onClick={importLegacy}>Import missing tasks</button> <button disabled={importing} onClick={()=>setLegacy([])}>Dismiss</button></p>}
      {!home&&<>
        <div className={s.tools}>
          <nav>{["All Tasks","Today","Upcoming","Completed","Unscheduled"].map(v=><button key={v} aria-pressed={view===v} onClick={()=>navigate(v)}>{v}</button>)}</nav>
          <div className={s.actions}><label className={s.search}><Search/><input type="search" placeholder="Search tasks..." aria-label="Search titles and notes" value={query} onChange={e=>{search(e.target.value);select("")}}/></label><button aria-label="Filter categories" aria-expanded={filters} aria-pressed={!!hidden.length} onClick={()=>setFilters(!filters)}><Funnel/></button><button aria-label="Reverse date order" aria-pressed={reverse} onClick={()=>sort(!reverse)}><ArrowUpDown/></button></div>
        </div>
        {filters&&<div className={s.filters}>{categories.map(c=><label key={c} data-category={c}><input type="checkbox" checked={!hidden.includes(c)} onChange={()=>hide(hidden.includes(c)?hidden.filter(x=>x!==c):[...hidden,c])}/>{c}</label>)}
        {!!hidden.length&&<button onClick={()=>hide([])}>Show all</button>}</div>}
      </>}
      {failed&&draft===undefined&&<div role="alert">{error}<button onClick={()=>write(failed.id,failed.task,failed.before)}>Retry</button><button onClick={()=>retry(undefined)}>Cancel</button></div>}
      {!offline&&!loaded&&<p role="status">Loading tasks…</p>}
      {loaded&&!offline&&!rows.length&&<section className={s.empty}>
        <ClipboardCheck/>
        <h2>{home?"No pending tasks":!tasks.length?"No tasks yet":"No matching tasks"}</h2>
        {!home&&(query||hidden.length>0||view!=="All Tasks")&&<button onClick={()=>{hide([]);navigate("All Tasks")}}>Show all tasks</button>}
        {!tasks.length&&<button onClick={()=>edit(null)}>Add your first task</button>}
      </section>}
      {rows.map((t,i)=><div key={t.id}>
        {rows[i-1]?.date.slice(0,7)!==t.date.slice(0,7)&&<h3>{pretty(t.date,{month:"long",year:"numeric"})}</h3>}
        <TaskRow task={t} today={today} expanded={focus===t.id} open={()=>select(focus===t.id?"":t.id)}
          toggle={()=>toggle(t)} edit={()=>edit(t)} remove={()=>{if(confirm("Delete “"+t.title+"”?"))write(t.id,undefined,t)}}/>
      </div>)}
      {home&&<Sources state={sources}/>}</>}</main>
    <Assistant saved={({action,task})=>{
      setTasks(old=>action==="delete"?old.filter(t=>t.id!==task.id):[...old.filter(t=>t.id!==task.id),task]);
      taskGeneration.current++;
      refreshTasks(n=>n+1);
    }}/>
    {draft!==undefined&&<TaskForm task={draft??undefined} date={view==="Unscheduled"?"":today} error={error} close={()=>{edit(undefined);retry(undefined)}} save={t=>write(t.id,t,draft??undefined)}/>}
  </div>
}





