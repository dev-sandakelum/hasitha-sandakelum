import {useEffect, useRef} from "react";
import {useMotionValue, useReducedMotion} from "framer-motion";
import type {MascotProps} from "./index";

const clamp=(n:number)=>Math.min(1,Math.max(0,n));
const {sin,cos,PI}=Math;
const shift=(x:number,y:number)=>`translate(${x} ${y})`;
const pose=(x:number,y:number,angle:number,sx=1,sy=1)=>
  `translate(${x} ${y}) rotate(${angle}) scale(${sx} ${sy}) translate(${-x} ${-y})`;

export function usePose({state,volume,replay,onSuccessEnd}:MascotProps){
  const root=useRef<SVGGElement>(null);
  const reduced=useReducedMotion();
  const mx=useMotionValue(0),my=useMotionValue(0),level=useMotionValue(0);
  const target=useRef({state,start:0});
  const callback=useRef(onSuccessEnd);
  useEffect(()=>{callback.current=onSuccessEnd},[onSuccessEnd]);
  useEffect(()=>{target.current={state,start:performance.now()}},[state,replay]);
  useEffect(()=>{
    const set=(n:number)=>level.set(Number.isFinite(n)?clamp(n):0);
    if(typeof volume==="number"){set(volume);return}
    set(volume.get());
    return volume.on("change",set);
  },[level,volume]);
  useEffect(()=>{
    const node=root.current!;
    const parts=Object.fromEntries(Array.from(node.querySelectorAll<SVGElement>("[data-part]"),el=>[el.dataset.part!,el]));
    const transform=(key:string,value:string)=>parts[key].setAttribute("transform",value);
    const opacity=(key:string,n:number)=>parts[key].setAttribute("opacity",String(clamp(n)));
    const sparks=Array.from(parts.sparks.children);
    const burst=Array.from(parts.burst.children);
    const origins=[[235,449],[435,250],[886,378],[1010,367],[1098,537]];
    function pointer(e:PointerEvent){
      const rect=node.ownerSVGElement!.getBoundingClientRect();
      const scale=1254/Math.max(1,rect.width);
      mx.set(Math.tanh((e.clientX-rect.left-rect.width/2)/250)*Math.min(5*scale,12));
      my.set(Math.tanh((e.clientY-rect.top-rect.height/2)/250)*Math.min(5*scale,10));
    }
    if(!reduced)window.addEventListener("pointermove",pointer);
    let frame=0,last=performance.now(),blinkAt=last+3500;
    const values=new Map<string,number>();
    function tick(now:number){
      const dt=Math.min(50,now-last);
      last=now;
      function ease(key:string,to:number,ms=210){
        const v=to+((values.get(key)??0)-to)*Math.exp(-3*dt/ms);
        values.set(key,v);
        return v;
      }
      const age=(now-target.current.start)/1000;
      if(target.current.state==="success"&&age>=1.25){
        target.current={state:"idle",start:now};
        callback.current?.();
      }
      const mode=target.current.state;
      const active=(name:string)=>Number(mode===name);
      const listen=ease("listen",active("listening")),think=ease("think",active("thinking"));
      const talk=ease("talk",active("speaking")),win=ease("win",active("success")),err=ease("err",active("error"));
      const idle=ease("idle",active("idle"));
      const t=reduced?0:now/1000, move=reduced?0:1;
      const v=ease("volume",level.get(),100);
      const hop=ease("hop",active("success")*sin(PI*clamp((age-.08)/.52)),65)*move;
      const anticipate=ease("prep",active("speaking")*sin(PI*clamp(age/.14)),45)*move;
      const stretch=move*(.023*sin(t*2)*idle+.03*v*talk-.045*anticipate);
      const x=ease("x",move*(1-think)*mx.get()/2),y=ease("y",move*(1-think)*my.get()/2);
      transform("character",shift(x+think*sin(3*t)*17,y-91*hop-24*talk*v*move+listen*10*move)+pose(625,1050,err*6+think*2*sin(3*t),1-stretch*.65+.025*listen,1+stretch-.055*err));
      const heat=ease("heat",active("speaking")*.95+active("success")*.6+active("thinking")*.32,300);
      const dim=ease("dim",active("error"),300);
      node.style.filter=`saturate(${1-.49*dim}) brightness(${1+.12*heat-.22*dim}) hue-rotate(${9*heat-14*dim}deg)`;
      const flicker=move*(1-.8*listen)*(.018*sin(t*5)+.01*sin(t*9));
      transform("back-flame",pose(650,545,think*5*sin(t*6)+flicker*70,1,1+listen*.15-err*.34+flicker));
      transform("flame-tip",pose(650,545,think*7*sin(t*6-.5)+flicker*75,1,1+listen*.15-err*.34+flicker));
      transform("body",pose(650,1050,0,1,1-.046*err));
      opacity("flame-tip",1-err*.85);
      opacity("blush",1);
      parts.blush.style.filter=`saturate(${1+win*1.7})`;
      if(now>blinkAt+210)blinkAt=now+3000+Math.random()*2000;
      const blink=move*Math.max(sin(PI*clamp((now-blinkAt)/180)),active("error")*Math.max(0,sin(PI*4*clamp(age/.65))));
      transform("eyes",pose(558,848,0,1,Math.max(.045,1+.18*listen-.96*blink)));
      opacity("eyes",1-win);
      opacity("happy",win);
      transform("pupils",shift(x+think*12*cos(t*4)+idle*5*sin(t*.95)**9,y+think*(-13+7*sin(t*4))));
      transform("eyebrows",shift(0,-28*listen+12*think)+pose(580,740,-6*err,1,1));
      const opening=think+talk*clamp((v-.06)*6)*(1-clamp((v-.84)*7));
      opacity("mouth",1-opening-err);
      transform("mouth",pose(550,900,0,1+.65*win+.45*talk*v,1+.28*win-.7*talk*(1-v)));
      opacity("open",opening);
      transform("open",pose(550,900,0,.65+talk*v, .68+talk*v));
      opacity("wavy",err);
      transform("headphones",pose(990,861,0,1+.08*v*listen,1+.08*v*listen));
      parts["ai-text"].style.filter=`brightness(${1+listen*.65})`;
      opacity("ai-text",1-err*(.44+.35*sin(t*24)));
      const flutter=move*(think*(1+sin(18*t))+.9*idle*Math.max(0,sin(.72*t))**24*(1+sin(22*t)));
      for(const side of ["left","right"])transform(side+"-wing",pose(914,542,flutter*(side==="left"?9:-9),1-.32*flutter,1));
      transform("butterfly",shift(0,move*3*sin(t*2-.5)+ease("lag",hop,230)*12));
      sparks.forEach((el,i)=>{
        const [ox,oy]=origins[i],a=t*2+i*2*PI/5;
        const fall=(t*.55+i*.21)%1;
        el.setAttribute("transform",shift(move*(think*(630+487*cos(a)-ox)+13*sin(t+i)),move*(think*(433+260*sin(a)-oy)+err*fall*460+23*sin(t*1.4+i)))+pose(ox,oy,move*13*sin(t+i),1-think*.67,1-think*.8));
        el.setAttribute("opacity",String(1-err*fall));
      });
      const progress=clamp((age-.1)/.85);
      const peak=clamp((v-.7)*4)*talk;
      opacity("burst",move*ease("pop",active("success")*(1-progress)+peak,110));
      if(!reduced&&(mode==="success"||mode==="speaking"))burst.forEach((el,i)=>{
        const a=i*137.5, radius=mode==="success"?progress:(t*1.6+i*.17)%1;
        el.setAttribute("transform",`rotate(${a} 625 640) translate(625 ${280-radius*270}) scale(${1-radius*.7})`);
      });
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener("pointermove",pointer)};
  },[mx,my,level,reduced]);
  return root;
}
