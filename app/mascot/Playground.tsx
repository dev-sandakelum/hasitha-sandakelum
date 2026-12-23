"use client";

import {useEffect,useState} from "react";
import {motion,useMotionValue} from "framer-motion";
import {Mascot,type MascotState} from "../../components/Mascot";
import s from "./preview.module.css";

const states = {
  idle:"Move your pointer around the flame to guide her gaze.",
  listening:"Raise the volume to pulse the headphones.",
  thinking:"Watch the embers orbit while she looks up.",
  speaking:"Adjust the volume to test mouth shapes and loud peaks.",
  success:"One happy hop, then back to idle.",
  error:"A double blink, a tilted head and fading sparks.",
};

export default function Playground(){
  const [state,setState]=useState<MascotState>("idle");
  const [replay,repeat]=useState(0);
  const [volume,setVolume]=useState(60);
  const [auto,simulate]=useState(false);
  const level=useMotionValue(.6);
  const audio=state==="listening"||state==="speaking";
  useEffect(()=>{
    if(!auto||!audio){level.set(volume/100);return}
    let frame=0;
    function sample(ms:number){
      level.set(Math.abs(Math.sin(ms*.009)*Math.cos(ms*.003))*volume/100);
      frame=requestAnimationFrame(sample);
    }
    frame=requestAnimationFrame(sample);
    return ()=>cancelAnimationFrame(frame);
  },[auto,audio,level,volume]);
  return <main className={s.page}>
    <section className={s.panel}>
      <Mascot size={640} state={state} replay={replay} volume={level} onSuccessEnd={()=>setState("idle")}/>
      <div className={s.controls}>
        <h1>Flame mascot</h1>
        <p aria-live="polite">{states[state]}</p>
        <div className={s.buttons}>{(Object.keys(states) as MascotState[]).map(name=>
          <button key={name} aria-pressed={state===name} onClick={()=>{setState(name);repeat(n=>n+1)}}>{name}</button>
        )}</div>
        <label htmlFor="volume">Volume <output>{volume}%</output></label>
        <input id="volume" type="range" min="0" max="100" value={volume} onChange={e=>setVolume(e.target.valueAsNumber)}/>
        <div className={s.meter}><motion.div style={{scaleX:audio?level:0}}/></div>
        <label><input type="checkbox" checked={auto} onChange={e=>{simulate(e.target.checked);if(e.target.checked&&!audio)setState("speaking")}}/> Simulate voice</label>
        <a href="/mascot-reference.png" target="_blank" rel="noopener noreferrer">View original artwork ↗</a>
      </div>
    </section>
  </main>;
}
