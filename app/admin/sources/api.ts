import {lookup} from "node:dns/promises";
import {request} from "node:https";
import {isIP} from "node:net";
import ipaddr from "ipaddr.js";
import {initial,type Config,type Notice} from "./model";

export class InputError extends Error {}
export function publicAddress(address:string){
  const ip=ipaddr.parse(address);
  return ip.range()==="unicast" && (ip.kind()==="ipv4" || (ip.match(ipaddr.parse("2000::") as never,3) && !/^2001:0|^2001:|^2002:|^3fff:/i.test(ip.toString())));
}
export function endpoint(c:Config){
  if(!c.name.trim()||c.name.length>100)throw new InputError("Enter a source name of up to 100 characters.");
  let url:URL;
  try{url=new URL(c.endpoint)}catch{throw new InputError("Enter a valid HTTPS endpoint.")}
  if(url.protocol!=="https:"||url.username||url.password||url.hash||isIP(url.hostname.replace(/[\[\]]/g,""))||url.hostname==="localhost")
    throw new InputError("Use a public HTTPS hostname without embedded login details or fragments.");
  if(/[\r\n]/.test(c.auth))throw new InputError("Check the Authorization value.");
  for(const [k,v] of new URLSearchParams(c.params)){
    if(!k)throw new InputError("Query parameters need names.");
    url.searchParams.append(k,v);
  }
  const names=Object.keys(initial.fields).map(k=>c.fields[k as keyof Config["fields"]]);
  if(names.some(n=>!n.trim())||new Set(names).size!==5)throw new InputError("Map each field to a distinct key.");
  return url;
}

export function mapItems(raw:unknown,c:Config):Notice[]{
  if(!Array.isArray(raw))throw new InputError("Expected a JSON array at the root.");
  const result=new Map<string,Notice>();
  for(const row of raw){
    if(!row||typeof row!=="object"||Array.isArray(row))throw new InputError("Expected objects in the array.");
    const f=c.fields;
    const id=row[f.id];
    if(!["string","number"].includes(typeof id)||!String(id).trim())throw new InputError("Check the ID mapping.");
    const text=(k:string)=>{
      if(typeof row[k]!=="string")throw new InputError("Expected text for "+k+". Check the field mapping.");
      return row[k] as string;
    };
    const title=text(f.title);
    if(!title.trim())throw new InputError("A notice has no title.");
    result.set(String(id),{id:String(id),title,body:text(f.body),type:text(f.type),createdAt:text(f.createdAt),
      updatedAt:typeof row.updatedAt==="string"?row.updatedAt:undefined,
      seen:typeof row.seen==="boolean"?row.seen:undefined,done:typeof row.done==="boolean"?row.done:undefined,
      source:row.source,state:row.state});
  }
  return [...result.values()];
}

export async function fetchItems(c:Config){
  const url=endpoint(c);
  const signal=AbortSignal.timeout(10000);
  const addresses=await Promise.race([lookup(url.hostname,{all:true}),new Promise<never>((_,reject)=>signal.addEventListener("abort",()=>reject(new Error())))]);
  if(!addresses.length||addresses.some(a=>!publicAddress(a.address)))throw new InputError("Only public API addresses are allowed.");
  const target=addresses[0];
  // Connect directly to the verified address while keeping TLS and Host bound to the hostname.
  const raw=await new Promise<string>((resolve,reject)=>{
    const req=request({hostname:target.address,port:url.port||443,servername:url.hostname,agent:false,signal,
      path:url.pathname+url.search,headers:{Host:url.host,Accept:"application/json",...(c.auth?{Authorization:c.auth}:{})}},res=>{
      const code=res.statusCode||0;
      if(code<200||code>=300){
        res.destroy();
        reject(new InputError([401,403].includes(code)?"Check the API credentials.":code>=300&&code<400?"Redirects are blocked. Enter the final HTTPS endpoint.":"API returned HTTP "+code));return;
      }
      const chunks:Buffer[]=[];
      let size=0;
      res.on("data",(chunk:Buffer)=>{
        size+=chunk.length;
        if(size>1048576){reject(new InputError("Response exceeds 1 MB."));res.destroy();return}
        chunks.push(chunk);
      });
      res.on("error",reject);
      res.on("end",()=>resolve(Buffer.concat(chunks).toString()));
    });
    req.on("error",reject);req.end();
  });
  let data:unknown;
  try{data=JSON.parse(raw)}catch{throw new InputError("Expected JSON from the API.")}
  const items=mapItems(data,c);
  const secrets=[c.auth,c.auth.replace(/^\S+\s+/,""),...url.searchParams.values()].filter(Boolean);
  return JSON.parse(JSON.stringify(items,(k,v)=>typeof v==="string"?secrets.reduce((s,x)=>s.replaceAll(x,"••••"),v):v)) as Notice[];
}
