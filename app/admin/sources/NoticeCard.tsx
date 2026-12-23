import {useRef,useState} from "react";
import Markdown from "react-markdown";
import {ArrowRight, CalendarDays, CalendarClock, ClipboardCheck, ExternalLink, Megaphone, Users, X, Star} from "lucide-react";
import type {Notice} from "./model";
import {parseNotice} from "./parseNotice";
import s from "./techmis.module.css";

function Body({text}:{text:string}) {
  return <Markdown skipHtml disallowedElements={["img"]} components={{
    a:({href,children})=>href && /^https?:\/\//i.test(href)
      ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
      : <span>{children}</span>
  }}>{text}</Markdown>;
}

export function NoticeCard({notice,mark,saving}:{notice:Notice;mark:(id:string,read:boolean)=>void;saving:boolean}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [open,setOpen]=useState(false);
  const n=parseNotice(notice);
  const Icon=/result/i.test(n.category)?ClipboardCheck:/timetable|academic|exam/i.test(n.category)?CalendarClock:Megaphone;
  const badge=<span className={s.badge}><Icon size={16}/>{n.category}</span>;
  const art=<span className={s.art} aria-hidden="true"><Icon size={46} strokeWidth={1.6}/></span>;
  return <div className={s.entry} data-tone={Icon===ClipboardCheck?"blue":Icon===CalendarClock?"purple":"green"}>
    <button type="button" className={s.card} aria-haspopup="dialog" onClick={()=>{
      const modal=dialog.current!;
      if(!notice.seen)mark(notice.id,true);
      setOpen(true);
      modal.showModal();
      modal.scrollTop=0;
    }}>
      {art}{badge}
      <strong>{!notice.seen&&<span className={s.dot} aria-label="Unread"/>}{n.title}</strong>
      {n.preview&&<span className={s.preview}>{n.preview}</span>}
      <span className={s.foot}><CalendarDays size={16}/>{n.posted?"Posted "+n.posted.split(/[ T]/)[0]:"Received "+notice.createdAt.slice(0,10)}
        <ArrowRight size={18}/></span>
    </button>
    <dialog ref={dialog} onClose={()=>setOpen(false)} aria-label={n.title} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
      {open&&<div className={s.content}>
        <button className={s.close} aria-label="Close notice" onClick={()=>dialog.current?.close()}><X size={18}/></button>
        {art}{badge}
        <button className={s.toggle} disabled={saving} onClick={()=>mark(notice.id,!notice.seen)}>
          {notice.seen?"Mark unread":"Mark read"}
        </button>
        <h2>{n.title}</h2>
        <div className={s.meta}>
          {n.posted&&<span>Posted {n.posted}</span>}
          {n.section&&<span>Section · {n.section}</span>}
          <span>Received {notice.createdAt.replace("T"," ").slice(0,16)}</span>
        </div>
        {n.audience&&<div className={s.audience}><Users size={18}/>For {n.audience}</div>}
        <Body text={n.summary}/>
        {n.action&&<div className={s.action}><b>Action required</b><Body text={n.action}/></div>}
        {(n.points||n.dates)&&<div className={s.columns}>
          {n.points&&<section><h3><Star size={18}/>Key points</h3><Body text={n.points}/></section>}
          {n.dates&&<section><h3><CalendarDays size={18}/>Important dates</h3><Body text={n.dates}/></section>}
        </div>}
        {n.original&&<a className={s.original} href={n.original} target="_blank" rel="noopener noreferrer">View / download original <ExternalLink size={16}/></a>}
        {n.note&&<small>{n.note}</small>}
        <small>{[notice.updatedAt&&"Updated "+notice.updatedAt.replace("T"," ").slice(0,16),typeof notice.done==="boolean"&&(notice.done?"Done":"Open")].filter(Boolean).join(" · ")}</small>
      </div>}
    </dialog>
  </div>;
}
