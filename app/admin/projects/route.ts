import type {NextRequest} from "next/server";
import {authorized} from "../owner";
import {projects} from "./store";
import {catalog} from "./model";
import {z} from "zod";

export async function POST(req:NextRequest){
  if(!authorized(req))return Response.json({error:"Sign in again."},{status:401});
  const input=z.union([z.object({load:z.literal(true)}),z.object({items:catalog,version:z.string().regex(/^(?:"[a-f0-9-]+")?$/i)})]).safeParse(await req.json().catch(()=>null));
  if(!input.success)return Response.json({error:"Check your project fields and link."},{status:400});
  try{
    return Response.json(await projects("load" in input.data?undefined:input.data));
  }catch(error){
    const conflict=error instanceof Error&&error.name==="PreconditionFailed";
    return Response.json({error:conflict?"Projects changed elsewhere. Reload before saving.":"Project storage unavailable. Please retry."},{status:conflict?409:503});
  }
}
