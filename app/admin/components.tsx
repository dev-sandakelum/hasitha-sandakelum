import { useEffect,useRef,useState } from "react";
import { Clock, Ellipsis, Pencil, Trash2, Plus, X, CalendarOff } from "lucide-react";
import { categories, pretty, validate, type Task } from "./tasks";
import s from "./admin.module.css";

type RowProps = {
  task: Task; today: string; expanded: boolean;
  open: ()=>void; toggle: ()=>void; edit: ()=>void; remove: ()=>void;
};

export function TaskRow({task:t,today,expanded,open,toggle,edit,remove}:RowProps){
  const done=t.status==="Completed";
  return <article className={s.card}>
    <div className={s.row}>
      <div className={s.date} data-today={t.date===today}>
        {t.date?<time dateTime={t.date} title={pretty(t.date)}>
          {pretty(t.date,{weekday:"short"})}<b>{t.date.slice(-2)}</b>
        </time>:<CalendarOff/>}
      </div>
      <div className={s.info}>
        <div className={s.title}>
          <input type="checkbox" aria-label={(done?"Reopen ":"Complete ")+t.title} checked={done} onChange={toggle}/>
          <button data-done={done} aria-expanded={expanded} onClick={open}>{t.title}</button>
        </div>
        <div className={s.meta}><Clock/>{t.start||(t.date?"All day":"Unscheduled")}{t.end&&" – "+t.end}
          <small data-category={t.category}>{t.category}</small>
        </div>
      </div>
      <div className={s.actions}>
        <button onClick={toggle}>{done?"Reopen":"Mark Done"}</button>
        <button aria-label={"Options for "+t.title} aria-expanded={expanded} onClick={open}><Ellipsis/></button>
      </div>
    </div>
    {expanded&&<div className={s.extra}>
      <p>{t.notes||pretty(t.date)}</p>
      <button onClick={edit}><Pencil/>Edit</button>
      <button onClick={remove}><Trash2/>Delete</button>
    </div>}
  </article>
}
export function TaskForm({task,date,save,close,error}:{task?:Task;date:string;save:(t:Task)=>void;close:()=>void;error:string}){
  const ref=useRef<HTMLDialogElement>(null);
  const [message,setMessage]=useState("");
  const id=useRef(task?.id);
  useEffect(()=>{ref.current?.showModal()},[]);
  return <dialog ref={ref} onCancel={close} aria-label="Task details">
    <form onSubmit={e=>{
      e.preventDefault();
      const data=new FormData(e.currentTarget);
      id.current??=crypto.randomUUID();
      const draft={...Object.fromEntries(data),id:id.current,status:task?.status??"Pending"} as Task;
      draft.title=draft.title.trim();
      const problem=validate(draft);
      setMessage(problem||"");
      if(!problem)save(draft);
    }}>
    <div className={s.bar}><h2>{task?"Edit task":"Add task"}</h2><button type="button" aria-label="Close" onClick={close}><X/></button></div>
    <label>Title<input name="title" required defaultValue={task?.title}/></label>
    <label>Category<select name="category" required defaultValue={task?.category||""}><option disabled value="">Select category</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
    <label>Date<input name="date" type="date" max="9999-12-31" min="0001-01-01" defaultValue={task?.date??date}/></label>
    <div className={s.bar}><label>Start<input name="start" type="time" defaultValue={task?.start}/></label><label>End<input name="end" type="time" defaultValue={task?.end}/></label></div>
    <button type="button" onClick={e=>{for(const name of ["date","start","end"])(e.currentTarget.form?.elements.namedItem(name) as HTMLInputElement).value=""}}>Clear schedule</button>
    <label>Notes<textarea name="notes" rows={3} defaultValue={task?.notes}/></label>
    {(message||error)&&<p role="alert">{message||error}</p>}
    <div className={s.bar}><button type="button" onClick={close}>Cancel</button><button className={s.primary}>{error?"Retry":task?"Save":<><Plus/>Add task</>}</button></div>
    </form>
  </dialog>
}

