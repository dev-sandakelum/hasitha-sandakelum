import "server-only";
import {GetObjectCommand,NoSuchKey,PutObjectCommand} from "@aws-sdk/client-s3";
import {storage} from "@/lib/r2";
import {catalog,studio,nexera,type Project} from "./model";

const initial:Project[]=[
  {id:studio,name:"Chassé Studio",stack:"Next.js · React · Java",description:"Write slides in React, preview them as you work, and use your phone as a remote over Wi-Fi.",details:"A presentation editor built with Next.js, React, and a Windows app. Your phone works as a remote.",visible:true,url:"",cover:"chasse-window.png"},
  {id:nexera,name:"NexEra",stack:"Next.js · TypeScript · Firebase",description:"A study space where university students can read notes, open PDFs, and test themselves with quizzes.",details:"A learning platform for notes, PDFs, quizzes, and progress tracking.",visible:true,url:"",cover:"nexera.jpg"},
];

export async function projects(write?:{items:Project[];version:string}){
  const r2=storage();
  if(!r2)throw Error("Storage unavailable");
  const params={Bucket:r2.bucket,Key:"private/admin/"+(process.env.VERCEL_ENV||"development")+"/projects.json"};
  const options={abortSignal:AbortSignal.timeout(10000)};
  if(write){
    const saved=await r2.client.send(new PutObjectCommand({...params,Body:JSON.stringify(write.items),
      ...(write.version?{IfMatch:write.version}:{IfNoneMatch:"*"})}),options);
    if(!saved.ETag)throw Error("Missing version");
    return {items:write.items,version:saved.ETag};
  }
  try{
    const file=await r2.client.send(new GetObjectCommand(params),options);
    if(!file.Body||!file.ETag)throw Error("Invalid catalog");
    return {items:catalog.parse(JSON.parse(await file.Body.transformToString())),version:file.ETag};
  }catch(error){
    if(error instanceof NoSuchKey)return {items:initial,version:""};
    throw error;
  }
}
