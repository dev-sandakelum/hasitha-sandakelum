import { useState, type FormEvent } from "react";
import { Star } from "lucide-react";
import { birthdayId, questions, sections } from "./birthday";
import s from "./birthday.module.css";

function Preview({q,i}:{q:number;i:number}) {
  const theme=q===9?i:0;
  const [sky,base,ink]=[
    ["#373047","#101629","#ffe0a0"],["#fcf4d9","#b8d4e4","#263456"],
    ["#fc7874","#7425b4","#fff89f"],["#fff","#eeeef1","#202630"]
  ][theme];
  
  const id="art"+q+"-"+i;
  const w=80;
  const wide=q===10&&i>0;
  return <svg className={s.art} viewBox="0 0 100 100" aria-hidden>
    <defs>
      <linearGradient id={id} x2="0" y2="1">
        <stop stopColor={sky}/>
        <stop offset="1" stopColor={base}/>
      </linearGradient>
      <clipPath id={id+"clip"}>{wide?<rect width="80" height={i===2?100:61}/>:<circle cx="40" cy="33" r="22"/>}</clipPath>
    </defs>
    <svg x={(100-w)/2} width={w} height="100" viewBox="0 0 80 100" preserveAspectRatio="none">
      <rect width="80" height="100" fill={`url(#${id})`}/>
      {theme!==3&&<g>
        <path d="M0 44L18 24 43 48 64 32 80 47V100H0Z" fill={base} opacity=".72"/>
        <path d="M0 60V34H14V60M64 60V34H80V60M0 39H80M0 47H80" stroke={ink} opacity=".5"/>
      </g>}
      <g clipPath={`url(#${id}clip)`}>
        <rect width="80" height="100" fill="#8c9ab8"/>
        <g transform={wide&&i===2?"translate(-28 -16) scale(1.7)":"translate(0 0)"}>
          <path d="M12 68Q14 43 40 43T68 68" fill="#263757"/>
          <circle cx="40" cy="32" r="12" fill="#efbb91"/>
          <path d="M27 33Q24 13 42 18Q56 17 53 33L46 25Q40 32 27 33" fill="#202039"/>
        </g>
      </g>
      {!wide&&<circle cx="40" cy="33" r="22" stroke={ink} fill="none"/>}
      {wide&&i===2&&<rect y="60" width="80" height="40" fill="#0a1533" opacity=".65"/>}
      <g fill={ink} textAnchor="middle" fontFamily="Georgia,serif">
        <text x="40" y="72" fontSize="8">Happy Birthday</text>
        <path d="M21 79H59" stroke={ink} strokeWidth=".6"/>
        <text x="40" y="89" fontSize="5">9th Batch</text>
      </g>
    </svg>
  </svg>
}

export default function Birthday({send,status,error}:{send:(e:FormEvent<HTMLFormElement>)=>void;status:string;error:string}){
  const [choice,setChoice]=useState<Record<number,string>>({});
  const sent=status==="sent";
  return <>
    <h1>{sent?"Thanks for your feedback!":"9th Batch Birthday Posts: Quick Feedback"}</h1>
    {sent?<p role="status">Your response has been saved.</p>:<>
      <p>We&apos;ve been posting birthday wishes for the batch for a year. Help us make the 2027 posts better. It takes 1 minute.</p>
      <p>Only questions 1 and 3 are required. Leave your name blank to stay anonymous.</p>
      <form onSubmit={send}>
        <input type="hidden" name="id" value={birthdayId}/>
        {questions.map(([title,options],index)=>{
          const q=index+1, key="q"+q, section=[1,4,11,14].indexOf(q);
          const required=q===1||q===3;
          const illustrated=[9,10].includes(q);
          return <div key={key}>
            {section>=0&&<h2>{sections[section]}</h2>}
            {q===9&&<p>Illustrative previews of the design options</p>}
            <fieldset disabled={status==="sending"}>
              <legend>{q}. {title} {required&&<em>Required</em>}{q===13&&<em>Select all that apply</em>}</legend>
              {q===14?<textarea aria-label={title} name={key} rows={4} maxLength={1000} placeholder="Share one change or idea (optional)"/>:!options.length?<input aria-label={title} type="text" name={key} maxLength={q===15?100:500} placeholder="Optional"/>:
              <div className={illustrated?s.gallery:s.choices}>
                {options.map((option,i)=>{
                  const sample=illustrated&&option!=="No preference"&&option!=="Don't mind";
                  return <label key={option} className={q===3?s.star:sample?s.sample:s.option}>
                    <input type={q===13?"checkbox":"radio"} name={key} value={option} required={required}
                      onChange={()=>setChoice(old=>({...old,[q]:option}))} aria-label={q===3?option+" out of 5":option}/>
                    {sample&&<Preview q={q} i={i}/>}
                    {q===3?<Star fill={Number(choice[q])>=i+1?"currentColor":"none"}/>:option}
                  </label>
                })}
              </div>}
              {q===12&&choice[q]==="Something was off"&&<input type="text" name="correction" aria-label="What should we correct?" placeholder="What should we correct? (optional)" maxLength={500}/>}
            </fieldset>
          </div>
        })}
        {error&&<p role="alert">{error}</p>}
        <button disabled={status==="sending"}>{status==="sending"?"Sending…":"Send feedback"}</button>
      </form>
    </>}
  </>
}


