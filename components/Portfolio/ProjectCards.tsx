"use client";
import {useRef,useState} from "react";
import Image from "next/image";
import {Plus,X} from "lucide-react";
import {studio,nexera,coverSrc,type Project} from "@/app/admin/projects/model";
import s from "./portfolio.module.css";

export default function ProjectCards({items}:{items:Project[]}){
  const [detail,setDetail]=useState<Project>();
  const dialog = useRef<HTMLDialogElement>(null);
  const [sample, setSample] = useState(0);
  return <>
    <div className={s.projects}>
      {items.map(p=><article key={p.id} className={s.project} style={{overflowWrap:"anywhere"}}>
        {p.cover&&<div className={s.projectVisual} data-kind={p.id===nexera?1:0}>
          <Image unoptimized src={coverSrc(p.cover)} alt={p.name} width={1042} height={596}/>
        </div>}
        <div className={s.projectInfo}>
          <span>{p.stack}</span><h3>{p.name}</h3><p>{p.description}</p>
          <button aria-label={"View "+p.name} onClick={()=>{setDetail(p);setSample(0);dialog.current?.showModal()}}><Plus size={19}/></button>
        </div>
      </article>)}
    </div>
      <dialog
        ref={dialog}
        className={s.dialog}
        data-studio={detail?.id===studio}
        aria-label={detail?.name} style={{overflowWrap:"anywhere"}}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div>
          <button onClick={() => dialog.current?.close()} aria-label="Close">
            <X />
          </button>
          <span>Featured project</span>
          <h2>{detail?.name}</h2>
          <p style={{whiteSpace:"pre-line"}}>{detail?.details||detail?.description}</p>
          {detail?.url&&<a href={detail.url} target="_blank" rel="noopener noreferrer">Open project ↗</a>}
          {detail?.id===studio ? (
            <Image
              src={"/portfolio/assets/chasse-editor.png"}
              alt="Chassé Studio slide editor showing static routes, dynamic routes and route groups"
              width={1603}
              height={906}
              sizes="(max-width: 1100px) 92vw, 1000px"
            />
          ) : detail?.id===nexera ? (
            <>
              <h3>
                Which data structure works on a first-in, first-out basis?
              </h3>
              {["Stack", "Queue", "Tree"].map((name, i) => (
                <button
                  key={name}
                  aria-pressed={sample === i + 1}
                  onClick={() => setSample(i + 1)}
                >
                  {name}
                </button>
              ))}
              <p role="status">
                {
                  [
                    "",
                    "Try again. Stacks remove the newest item first.",
                    "Correct! Queues remove the oldest item first.",
                    "Try again. Trees organize items into branches.",
                  ][sample]
                }
              </p>
            </>
          ) : detail?.cover ? <Image unoptimized src={coverSrc(detail.cover)} alt={detail.name} width={1042} height={596}/> : null}
        </div>
      </dialog>
  </>;
}
