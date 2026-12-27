import {mergeTechmis} from "./model";
import {createCipheriv,createDecipheriv,createHmac,randomBytes,timingSafeEqual} from "node:crypto";
import {linkSnapshot} from "../../site-links/store";
import {managePosts} from "../../blogs/store";
import {manageFeedback,request} from "../../feedback/store";
import {changeTask} from "../taskStore";
import {validTask} from "../assistant/model";
import {type Task} from "../tasks";
import {openSources} from "./storage";
import {NextRequest,NextResponse} from "next/server";
import {fetchItems,InputError} from "./api";
import {initial,type Config,type Notice} from "./model";

type RecordData={builtin?:"tecmis";config:Config;items:Notice[];updated:string;error:string};
const reply=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{"Cache-Control":"no-store"}});
function equal(a:string,b:string){
  return Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
}

function tecmisConfig():Config{
  const link=process.env.TECMIS_ACCESS_LINK;
  const key=process.env.TECMIS_API_KEY;
  if(!link||!key)throw new InputError("TECMIS is unavailable. Check the server environment.");
  let url:URL;
  try{url=new URL(link)}catch{throw new InputError("Invalid TECMIS server endpoint.")}
  url.searchParams.set("key",key);
  return {...initial,name:"TECMIS",endpoint:url.toString()};
}
function newestFirst(a:Notice,b:Notice){
  const left=Date.parse(a.createdAt);
  const right=Date.parse(b.createdAt);
  if(Number.isNaN(left)) return Number.isNaN(right)?0:1;
  if(Number.isNaN(right)) return -1;
  return right-left;
}
export async function POST(req:NextRequest){
  const token=process.env.PERSONALHQ_OWNER_TOKEN;
  const key=Buffer.from(process.env.PERSONALHQ_DATA_KEY||"","hex");
  if(!token||key.length!==32)return reply({error:"Owner access is not configured."},503);
  if(req.headers.get("x-personalhq")!=="1"||!req.headers.get("content-type")?.startsWith("application/json"))return reply({},403);
  const sign=(value:string)=>createHmac("sha256",key).update(value).digest("hex");
  const session=(expiry:string)=>expiry+"."+sign(token+":"+expiry);
  const cookie=req.cookies.get("phq")?.value||"";
  const expiry=cookie.split(".")[0];
  try{
    const {action,password,id,noticeId,config,proof,name,before,version,closed,task,post,form,archived,responseId}=await req.json();
    if(action==="login"||action==="logout"){
      const login=action==="login";
      if(login&&(typeof password!=="string"||!equal(password,token)))return reply({error:"Invalid owner token."},401);
      const res=reply({ok:true});
      const value=login?session(String(Date.now()+28800000)):"";
      const options={httpOnly:true,sameSite:"strict" as const,secure:req.nextUrl.protocol==="https:",maxAge:login?28800:0};
      res.cookies.set("phq",value,{...options,path:"/admin"});
      res.cookies.set("phq-api",value,{...options,path:"/api"});
      return res;
    }
    if(!(Number(expiry)>Date.now()&&equal(cookie,session(expiry))))return reply({error:"Sign in to access REST sources."},401);
    if(action==="links-list")return reply(await linkSnapshot());
    if(action==="links-save"){
      if(!config)return reply({error:"Missing destinations."},400);
      if(typeof version!=="string"||!/^[a-f0-9-]{36}$/i.test(version))return reply({error:"Reload before saving."},409);
      return reply(await linkSnapshot(config,version));
    }
    if(typeof action==="string"&&action.startsWith("blog-")){
      const result=await managePosts(action,post);
      if(result&&"error" in result){
        const message=String(result.error);
        return reply(result,message.includes("changed elsewhere")?409:message.includes("unavailable")?404:message.includes("confirm the save")?502:400);
      }
      return reply(result);
    }
    if(typeof action==="string"&&action.startsWith("feedback-"))return reply(await manageFeedback(action,id,before,closed,form,archived,responseId));
    if(action==="tasks-list")return reply(await request<Task[]>("admin_tasks?select=*&order=id"));
    if(["tasks-save","tasks-import","tasks-delete"].includes(action)){
      if(typeof id!=="string"||!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id))throw new InputError("Invalid task ID.");
      if(action==="tasks-import"){
        if(!validTask(task)||task.id!==id)throw new InputError("Invalid task.");
        await request("admin_tasks","POST",task,"return=representation,resolution=ignore-duplicates");
      }else{
        if((action==="tasks-delete"?before:task)?.id!==id)throw new InputError("Invalid task.");
        const result=await changeTask(action==="tasks-delete"
          ?{action:"delete",task:before,before}
          :{action:before?"update":"add",task,before});
        if(result==="invalid")throw new InputError("Invalid task.");
        if(result==="conflict")return reply({error:"Task changed elsewhere."},409);
      }
      return reply({ok:true});
    }
    const seal=(data:RecordData)=>{
      const iv=randomBytes(12);
      const cipher=createCipheriv("aes-256-gcm",key,iv);
      const bytes=Buffer.concat([cipher.update(JSON.stringify(data)),cipher.final()]);
      return Buffer.concat([iv,cipher.getAuthTag(),bytes]).toString("base64");
    };
    const unpack=(row:{data:string}):RecordData=>{
      const buf=Buffer.from(row.data,"base64");
      const cipher=createDecipheriv("aes-256-gcm",key,buf.subarray(0,12));
      cipher.setAuthTag(buf.subarray(12,28));
      return JSON.parse(Buffer.concat([cipher.update(buf.subarray(28)),cipher.final()]).toString());
    };
    try{
      const store=await openSources();
      // Bind an existing TECMIS source once, preserving its URL, toggle and cached notices.
      const rows=store.rows;
      if(!rows.some(row=>unpack(row).builtin==="tecmis")&&process.env.TECMIS_ACCESS_LINK){
        const target=URL.parse(process.env.TECMIS_ACCESS_LINK);
        const existing=rows.find(row=>{
          const {config}=unpack(row);
          const url=URL.parse(config.endpoint);
          return target&&url&&url.origin===target.origin&&url.pathname===target.pathname&&/tech?mis/i.test(config.name);
        });
        const preset:RecordData={builtin:"tecmis",config:{...initial,name:"TECMIS"},items:[],updated:"",error:""};
        if(existing){
          const old=unpack(existing);
          existing.data=seal({...old,builtin:"tecmis",config:{...preset.config,name:old.config.name}});
        }else{
          if(!rows.some(r=>r.id==="tecmis"))rows.push({id:"tecmis",enabled:0,version:0,data:seal(preset)});
        }
      }
      if(action==="test"||action==="save"){
        const signature=sign(JSON.stringify(config));
        if(action==="save"&&(!proof||!equal(sign("tested:"+signature),proof)))throw new InputError("Test this configuration first.");
        const items=await fetchItems(config);
        if(action==="test")return reply({proof:sign("tested:"+signature),count:items.length,preview:items.sort(newestFirst).slice(0,3).map(({id,title,type,body,createdAt})=>({id,title,type,createdAt,body:body.slice(0,400)}))});
        if(!rows.some(r=>r.id===signature))rows.push({id:signature,enabled:0,version:0,data:seal({config,items,updated:new Date().toISOString(),error:""})});
      }else if(action==="read"||action==="unread"){
        const row=rows.find(r=>r.id===id&&r.enabled);
        if(!row)throw new InputError("Source unavailable.");
        const data=unpack(row);
        const notice=data.items.find(item=>item.id===noticeId);
        if(data.builtin!=="tecmis"||!notice)throw new InputError("Notice unavailable.");
        if(notice.seen!==(action==="read")){
          notice.seen=action==="read";
          row.data=seal(data);
        }
      }else if(action==="rename"){
        if(typeof name!=="string"||!name.trim()||name.trim().length>100)throw new InputError("Enter a name of up to 100 characters.");
        const row=rows.find(r=>r.id===id);
        if(!row)throw new InputError("Source no longer available.");
        const data=unpack(row);
        data.config.name=name.trim();
        row.data=seal(data);
      }else if(action==="disable"||action==="enable"){
        const row=rows.find(r=>r.id===id);
        if(action==="enable"&&row&&!row.enabled&&unpack(row).builtin==="tecmis"){
          const data=unpack(row);
          data.items=mergeTechmis(data.items,await fetchItems(tecmisConfig()));
          data.updated=new Date().toISOString();
          data.error="";
          row.data=seal(data);
        }
        if(!row)throw new InputError("Source no longer available.");
        row.enabled=Number(action==="enable");
      }else if(action==="refresh"){
        const row=rows.find(r=>r.id===id);
        if(row?.enabled){
          const data=unpack(row);
          try{
            const incoming=await fetchItems(data.builtin?tecmisConfig():data.config);
            data.items=data.builtin?mergeTechmis(data.items,incoming):incoming;
            data.updated=new Date().toISOString();data.error="";
          }catch(e){data.error=e instanceof InputError?e.message:"Connection failed or timed out."}
          row.data=seal(data);
        }
      }
      const savedRows=await store.save(action==="refresh");
      const sources=savedRows.map(row=>{
        const {config,items,updated,error,builtin}=unpack(row);
        return {id:row.id,builtin,name:config.name,enabled:!!row.enabled,updated,error,protected:!!(config.auth||config.params||config.endpoint.includes("?")),items:row.enabled?items.sort(newestFirst).map(({id,title,body,type,createdAt,seen,done,updatedAt})=>({id,title,body,type,createdAt,seen,done,updatedAt})):[]};
      });
      const result=reply({sources});
      if(action==="list")result.cookies.set("phq-api",cookie,{httpOnly:true,sameSite:"strict",secure:req.nextUrl.protocol==="https:",path:"/api",expires:new Date(Number(expiry))});
      return result;
    }catch(error){
      if(error instanceof InputError)throw error;
      console.error("REST source storage failed",error instanceof Error?error.name:"Unknown");
      const message="REST source settings are unavailable. Retry in Settings.";
      if(action!=="list")return reply({error:message},503);
      const result=reply({sources:[],warning:message});
      result.cookies.set("phq-api",cookie,{httpOnly:true,sameSite:"strict",secure:req.nextUrl.protocol==="https:",path:"/api",expires:new Date(Number(expiry))});
      return result;
    }
  }catch(e){
    if(e instanceof InputError)return reply({error:e.message},/changed elsewhere|Sources changed/.test(e.message)?409:/unavailable|no longer available/.test(e.message)?404:400);
    return reply({error:"The request could not be completed."},500);
  }
}





