"use client";

import {useEffect, useLayoutEffect, useRef, useState} from "react";
import {Check, CircleAlert, Copy, LockKeyhole, WifiOff, X} from "lucide-react";
import {AdminFailure, describe, diagnostics, group, issueEvent, recoveredEvent, report, type Issue} from "./issues";
import s from "./errors.module.css";

export default function ErrorCenter() {
  const [queue,setQueue] = useState<Issue[]>([]);
  useEffect(()=>{
    const stale = new Map<string,string>();
    function receive(event: Event) {
      const issue = (event as CustomEvent<Issue>).detail;
      const key = group(issue);
      if (issue.background && stale.get(key) === issue.code) return;
      if (issue.background) stale.set(key,issue.code);
      setQueue(previous=>{
        if (issue.background && previous.some(item=>!item.background&&group(item)===key)) return previous;
        const pending = previous.filter(item=>group(item)!==key);
        if (issue.background) return [...pending,issue];
        const next = pending.findIndex(item=>item.background);
        pending.splice(next<0?pending.length:next,0,issue);
        return pending;
      });
    }
    function clear(event: Event) {
      const key = (event as CustomEvent<string>).detail;
      stale.delete(key);
      setQueue(previous=>previous.filter((item,index)=>index===0||group(item)!==key));
    }
    function unexpected(reason: unknown) {
      if (reason instanceof AdminFailure || (reason instanceof Error && reason.name==="AbortError")) return;
      report({area:"Admin",operation:"Workspace"},"ADM-UI-002");
    }
    const error = (event: ErrorEvent)=>unexpected(event.error);
    const rejection = (event: PromiseRejectionEvent)=>unexpected(event.reason);
    window.addEventListener(issueEvent,receive);
    window.addEventListener(recoveredEvent,clear);
    window.addEventListener("error",error);
    window.addEventListener("unhandledrejection",rejection);
    return ()=>{
      window.removeEventListener(issueEvent,receive);
      window.removeEventListener(recoveredEvent,clear);
      window.removeEventListener("error",error);
      window.removeEventListener("unhandledrejection",rejection);
    };
  },[]);
  const issue=queue[0];
  return issue ? <ErrorDialog key={group(issue)+issue.at} issue={issue}
    dismiss={()=>setQueue(old=>old.filter(item=>item!==issue))}/> : null;
}

function ErrorDialog({issue,dismiss}:{issue:Issue;dismiss:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [copy,setCopy]=useState("");
  const [remaining,setRemaining]=useState<number|null>(null);
  const [offline,setOffline]=useState(issue.code==="ADM-NET-001");
  useLayoutEffect(()=>{
    const el=dialog.current!;
    const previous=document.activeElement;
    el.showModal();
    el.querySelector<HTMLButtonElement>("[data-dismiss]")?.focus();
    const update=()=>setOffline(!navigator.onLine);
    window.addEventListener("online",update);
    window.addEventListener("offline",update);
    const until=issue.until;
    const tick=()=>setRemaining(Math.max(0,Math.ceil(((until??0)-Date.now())/1000)));
    const timer=until?window.setInterval(tick,1000):undefined;
    if(until)tick();
    return ()=>{
      window.clearInterval(timer);
      window.removeEventListener("online",update);
      window.removeEventListener("offline",update);
      el.close();
      if(previous instanceof HTMLElement&&previous.isConnected)previous.focus({preventScroll:true});
    };
  },[issue]);
  const [title,body]=describe(issue);
  const {code,status,area,operation}=issue;
  const login=code==="ADM-AUTH-001"&&area!=="Sign-in";
  const review=code==="ADM-DATA-001"||issue.write;
  const action=login?()=>window.open("/admin","_blank","noopener,noreferrer"):
    code==="ADM-AUTH-002"||area==="Sign-in"?undefined:review?issue.review:issue.retry;
  const Icon=code.startsWith("ADM-NET")?WifiOff:code.startsWith("ADM-AUTH")?LockKeyhole:CircleAlert;
  return <dialog ref={dialog} className={s.dialog} aria-labelledby="issue-title" aria-describedby="issue-text"
    onCancel={event=>{event.preventDefault();dismiss()}}
    onClick={event=>{if(event.target===event.currentTarget)dismiss()}}>
    <div className={s.panel}>
      <header>
        <span className={s.icon} data-warning={review||offline||!!issue.until}><Icon size={19}/></span>
        {area} · {operation}
        <button aria-label="Close error" onClick={dismiss}><X size={18}/></button>
      </header>
      <h2 id="issue-title">{title}</h2>
      <p id="issue-text">{body} {remaining ? "Try again in "+remaining+"s." : ""}</p>
      <div className={s.details}>
        <code>{code}</code>{status && <span>HTTP {status}</span>}
        <button aria-label="Copy error details" onClick={async()=>{
          try{await navigator.clipboard.writeText(diagnostics(issue));setCopy("Copied")}
          catch{setCopy("Select the code to copy it manually.")}
        }}>{copy==="Copied"?<Check size={15}/>:<Copy size={15}/>}Copy</button>
      </div>
      <small role="status">{copy}</small>
      <footer>
        <button data-dismiss onClick={dismiss}>{action?"Dismiss":"Got it"}</button>
        {action&&<button className={s.primary} disabled={offline||!!(issue.until&&remaining!==0)}
          onClick={()=>{dismiss();action()}}>{login?"Sign in":review?"Review latest":"Try again"}</button>}
      </footer>
    </div>
  </dialog>;
}
