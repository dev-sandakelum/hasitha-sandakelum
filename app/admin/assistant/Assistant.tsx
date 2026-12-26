"use client";

import {useEffect,useRef,useState} from "react";
import {ArrowUp,ImagePlus,Minus,X,LoaderCircle,Hand,ShieldCheck,Zap} from "lucide-react";
import {Mascot,type MascotState} from "../../../components/Mascot";
import {TaskForm} from "../components";
import {iso,pretty,type Task} from "../tasks";
import {maxBytes} from "../../blogs/images";
import {fields,historyLimit,type Change,type Message,type Reply} from "./model";
import s from "./assistant.module.css";
import {adminJson,report as showIssue} from "../errors/issues";

const modes=[
  ["ask",Hand,"Ask before every task change"],
  ["smart",ShieldCheck,"Auto-add single text tasks. Review everything else"],
  ["full",Zap,"Full to-do access, including automatic deletion"],
] as const;
type Mode=typeof modes[number][0];

type Turn=Message & {matches?:Task[]};
const greeting="I can help with your to-dos. Tell me what to do or upload an image.";
const describe=(t:Task)=>[pretty(t.date),t.start,t.end&&"– "+t.end,t.category,t.status].filter(Boolean).join(" · ");

export default function Assistant({saved}:{saved:(change:Change)=>void}){
  const [mode,setMode]=useState<Mode>("ask");
  const [open,show]=useState(false);
  const [text,type]=useState("");
  const [image,attach]=useState<File>();
  const [messages,setMessages]=useState<Turn[]>([]);
  const [changes,propose]=useState<Change[]>([]);
  const [editing,edit]=useState<Change>();
  const [state,react]=useState<MascotState>("idle");
  const [busy,setBusy]=useState(false);
  const [error,report]=useState("");
  const file=useRef<HTMLInputElement>(null);
  const thread=useRef<HTMLDivElement>(null);
  const dock=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!open||editing)return;
    function dismiss(event:PointerEvent){
      if(event.target instanceof Element&&event.target.closest("dialog"))return;
      if(dock.current&&!event.composedPath().includes(dock.current))show(false);
    }
    document.addEventListener("pointerdown",dismiss,true);
    return ()=>document.removeEventListener("pointerdown",dismiss,true);
  },[open,editing]);
  const pending=useRef<AbortController|null>(null);
  useEffect(()=>()=>pending.current?.abort(),[]);
  useEffect(()=>{
    if(state!=="speaking")return;
    const timer=setTimeout(()=>react("idle"),1900);
    return ()=>clearTimeout(timer);
  },[state]);
  useEffect(()=>{
    if(open&&thread.current)thread.current.scrollTop=thread.current.scrollHeight;
  },[messages,open,error,busy]);
  function choose(value?:File){
    if(value&&(value.size>maxBytes||!/^image\/(png|jpeg|webp)$/.test(value.type))){
      showIssue({area:"Assistant",operation:"Choose image"},value.size>maxBytes?"ADM-FILE-001":"ADM-FILE-002");
      report("Choose a JPEG, PNG or WebP up to 4 MB.");react("error");return;
    }
    attach(value);report("");react("idle");
  }
  async function submit(change?:Change){
    if(pending.current||(!change&&(!text.trim()&&!image||changes.length)))return;
    const controller=new AbortController();
    pending.current=controller;
    setBusy(true);report("");react("thinking");
    try{
      const form=new FormData();
      form.set("day",iso(new Date()));
      form.set("text",text.trim());
      form.set("history",JSON.stringify(messages.slice(-historyLimit).map(({role,text,context})=>({
        role,text:text.slice(0,2000),context:context?.slice(0,4000)
      }))));
      if(image)form.set("image",image);
      async function request(change?:Change){
        return adminJson("/admin/assistant",{
          method:"POST",signal:controller.signal,
          headers:{"X-PersonalHQ":"1",...(change?{"Content-Type":"application/json"}:{})},
          body:change?JSON.stringify(change):form,
        },{area:"Assistant",operation:change?"Save task":"Plan tasks",write:!!change,
          valid:v=>change?v.saved===true:Array.isArray(v.changes)&&Array.isArray(v.matches)&&typeof v.message==="string"});
      }
      async function save(change:Change){
        await request(change);
        saved(change);
        propose(old=>old.filter(item=>item!==change));
        setMessages(old=>[...old,{role:"assistant",text:(change.action==="delete"?"Deleted":change.action==="add"?"Added":"Updated")+" “"+change.task.title+"”."}]);
      }
      if(change){
        await save(change);
        react("success");
      }else{
        const answer:Reply=await request();
        const auto=answer.changes.length>0 && (mode==="full" ||
          (mode==="smart" && !image && answer.changes.length===1 && answer.changes[0].action==="add"));
        const context=JSON.stringify({
          displayedTaskIds:answer.matches.map(t=>t.id),
          proposals:answer.changes.map(({action,task})=>({action,task})),
        });
        setMessages(old=>[...old,
          {role:"user",text:[text.trim(),image?.name].filter(Boolean).join("\n"),context:answer.transcript},
          {role:"assistant",text:auto?"Applying task changes…":answer.message,matches:answer.matches,context},
        ]);
        propose(answer.changes);type("");attach(undefined);
        if(auto){
          for(const item of answer.changes)await save(item);
          react("success");
        }else react("speaking");
      }
    }catch(e){
      if(!controller.signal.aborted){
        report(e instanceof Error&&!(e instanceof SyntaxError)?e.message:"Connection failed. Please retry.");
        react("error");
      }
    }finally{pending.current=null;setBusy(false)}
  }
  return <>
    <div ref={dock} className={s.dock} onKeyDown={e=>{if(e.key==="Escape")show(false)}}>
      <section className={s.panel} inert={!open} aria-label="To-do assistant">
        <div className={s.top}><strong>To-do assistant</strong>
          <div role="group" aria-label="Task approvals" className={s.modes}>
            {modes.map(([id,Icon,label])=><button key={id} title={label} aria-label={label}
              aria-pressed={mode===id} disabled={busy||!!changes.length} data-mode={id}
              onClick={()=>{
                if(id==="full" && mode!==id && !window.confirm("Allow automatic task creation, edits and deletions until you switch modes or refresh?"))return;
                setMode(id);
              }}><Icon aria-hidden="true"/></button>)}
          </div>
          <button aria-label="Minimize chat" onClick={()=>show(false)}><Minus/></button>
        </div>
        <div className={s.thread} ref={thread} role="log">
          <p>{greeting}</p>
          {messages.map((m,i)=><div key={i}>
            <p data-role={m.role}>{m.text}</p>
            {m.matches?.map(t=><div className={s.item} key={t.id}><strong>{t.title}</strong><small>{describe(t)}</small>{t.notes}</div>)}
          </div>)}
          {changes.map(c=><div className={s.item} key={c.task.id}>
            <small>{c.action==="add"?"New task":c.action==="update"?"Update task":"Delete task"}</small>
            <strong>{c.task.title}</strong>
            <small>{describe(c.task)}</small>{c.task.notes}
            {c.before&&c.action==="update"&&fields.map(k=>c.before![k]!==c.task[k]&&
              <div key={k}>{k} · {c.before![k]||"None"} → {c.task[k]||"None"}</div>)}
            <div className={s.buttons}>
              <button disabled={busy} data-action={c.action} onClick={()=>submit(c)}>
                {c.action==="delete"?"Confirm delete":c.action==="add"?"Add task":"Save changes"}
              </button>
              {c.action!=="delete"&&<button disabled={busy} onClick={()=>edit(c)}>Edit</button>}
              <button disabled={busy} onClick={()=>{propose(old=>old.filter(item=>item!==c));report("");react("idle")}}>Dismiss</button>
            </div>
          </div>)}
          {busy&&<div className={s.wait}><LoaderCircle/>{changes.length?"Saving…":image?"Reading image…":"Thinking…"}</div>}
          {error&&<p role="alert">{error}</p>}
        </div>
        {!changes.length&&<div className={s.compose}>
          {image&&<button disabled={busy} aria-label="Remove image" onClick={()=>choose()}>{image.name}<X/></button>}
          <textarea disabled={busy} value={text} rows={2} aria-label="Ask about to-dos" maxLength={2000}
            placeholder="Add a task or ask about your list…"
            onPaste={e=>{const pasted=e.clipboardData.files[0];if(pasted){e.preventDefault();choose(pasted)}}}
            onChange={e=>type(e.target.value)}
            onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void submit()}}}/>
          <div className={s.buttons}>
            <input ref={file} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{if(e.target.files?.[0])choose(e.target.files[0]);e.target.value=""}}/>
            <button disabled={busy} onClick={()=>file.current?.click()}><ImagePlus/> Image</button>
            <button disabled={busy||(!image&&!text.trim())} aria-label="Send request" data-action="send" onClick={()=>submit()}><ArrowUp/></button>
          </div>
        </div>}
      </section>
      <button className={s.launch} onClick={()=>show(!open)} aria-expanded={open} aria-label="Toggle to-do assistant">
        <Mascot size={72} state={state} volume={state==="speaking"?.68:0}/>
      </button>
    </div>
    {editing&&<TaskForm task={editing.task} date="" close={()=>edit(undefined)} error="" save={task=>{
      propose(old=>old.map(c=>c===editing?{...c,task}:c));edit(undefined);
    }}/>}
  </>;
}
