import type {NextRequest} from "next/server";
import {getImage,putImage} from "@/lib/r2";
import {authorized,ownerSession} from "../../owner";
import {decodeUpload} from "../../imageObject";
import {projects} from "../store";
import {z} from "zod";

export async function POST(req:NextRequest){
  if(!authorized(req))return Response.json({error:"Sign in again."},{status:401});
  const bytes=await decodeUpload(req);
  if(bytes instanceof Response)return bytes;
  const key=crypto.randomUUID();
  await putImage("projects",key,bytes);
  return Response.json({key});
}
export async function GET(req:NextRequest){
  const key=req.nextUrl.searchParams.get("id");
  if(!key||!z.uuid().safeParse(key).success||(!ownerSession(req)&&!(await projects()).items.some(p=>p.visible&&p.cover===key)))
    return new Response(null,{status:404});
  const image=await getImage("projects",key);
  return image?new Response(image.body,{headers:{"Content-Type":"image/webp","Cache-Control":"private, no-store"}}):new Response(null,{status:404});
}
