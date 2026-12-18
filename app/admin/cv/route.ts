import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

function authorized(req: NextRequest) {
  const token = process.env.PERSONALHQ_OWNER_TOKEN;
  const key = Buffer.from(process.env.PERSONALHQ_DATA_KEY || "", "hex");
  if (!token || key.length !== 32 || req.headers.get("x-personalhq") !== "1") return false;
  const cookie = req.cookies.get("phq")?.value || "";
  const expiry = cookie.split(".")[0];
  const expected = expiry + "." + createHmac("sha256", key).update(token + ":" + expiry).digest("hex");
  return Number(expiry) > Date.now() && Buffer.byteLength(cookie) === Buffer.byteLength(expected) &&
    timingSafeEqual(Buffer.from(cookie), Buffer.from(expected));
}

function storage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Storage is not configured.");
  return { url: new URL("/storage/v1/object/cv/current.pdf", url), headers: { apikey: key, Authorization: "Bearer " + key } };
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({error:"Sign in through Settings."}, {status:401});
  try {
    const {url,headers} = storage();
    const response = await fetch(url, {headers, cache:"no-store"});
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      if (response.status === 404 || error?.code === "NoSuchKey") return NextResponse.json({exists:false});
      throw new Error();
    }
    return NextResponse.json({exists:true, updated:response.headers.get("last-modified")});
  } catch {
    return NextResponse.json({error:"Could not check the CV. Please retry."}, {status:502});
  }
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({error:"Sign in through Settings."}, {status:401});
  if (Number(req.headers.get("content-length")) > 5 * 1024 * 1024 + 65536) return NextResponse.json({error:"PDF must be 5 MB or less."}, {status:413});
  try {
    const file = (await req.formData()).get("file");
    if (!(file instanceof File) || file.size === 0 || file.size > 5 * 1024 * 1024 || !file.name.toLowerCase().endsWith(".pdf") || file.type !== "application/pdf")
      return NextResponse.json({error:"Choose a PDF of up to 5 MB."}, {status:400});
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-")
      return NextResponse.json({error:"This file is not a valid PDF."}, {status:400});
    const {url,headers} = storage();
    const response = await fetch(url, {method:"POST", headers:{...headers,"Content-Type":"application/pdf","x-upsert":"true","Cache-Control":"no-cache"}, body:bytes});
    if (!response.ok) throw new Error();
    return NextResponse.json({ok:true});
  } catch {
    return NextResponse.json({error:"Upload failed. Please retry."}, {status:502});
  }
}

export async function DELETE(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({error:"Sign in through Settings."}, {status:401});
  try {
    const {url,headers} = storage();
    const response = await fetch(url, {method:"DELETE",headers});
    if (!response.ok && response.status !== 404) throw new Error();
    return NextResponse.json({ok:true});
  } catch {
    return NextResponse.json({error:"Could not remove the CV. Please retry."}, {status:502});
  }
}
