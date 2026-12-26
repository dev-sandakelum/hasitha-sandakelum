"use client";

import {useEffect} from "react";
import {messages,report} from "./errors/issues";
import s from "./errors/errors.module.css";

export default function AdminError({retry}:{retry:()=>void}){
  useEffect(()=>{
    report({area:"Admin",operation:"Open view",retry},"ADM-UI-001");
  },[retry]);
  const [title,description]=messages["ADM-UI-001"];
  return <main className={s.fallback}>
    <code>ADM-UI-001</code>
    <h2>{title}</h2><p>{description}</p>
    <button onClick={retry}>Try again</button>
  </main>;
}
