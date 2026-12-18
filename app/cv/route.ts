import { readFile } from "node:fs/promises";
import path from "node:path";

export async function GET(request: Request) {
  const disposition = new URL(request.url).searchParams.has("preview") ? "inline" : "attachment";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return new Response("CV temporarily unavailable.", {status:503});
  try {
    const response = await fetch(new URL("/storage/v1/object/cv/current.pdf", url), {
      headers:{apikey:key, Authorization:"Bearer " + key}, cache:"no-store",
    });
    let data: ArrayBuffer;
    const missing = !response.ok && (response.status === 404 || (await response.json().catch(() => null))?.code === "NoSuchKey");
    if (missing) {
      data = Uint8Array.from(await readFile(path.join(process.cwd(), "public", "portfolio", "Hasitha-Sandakelum-CV.pdf"))).buffer;
    } else if (response.ok) {
      data = await response.arrayBuffer();
    } else {
      return new Response("CV temporarily unavailable.", {status:503});
    }
    return new Response(data, {headers:{"Content-Type":"application/pdf","Content-Disposition":disposition+'; filename="Hasitha-Sandakelum-CV.pdf"',"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
  } catch {
    return new Response("CV temporarily unavailable.", {status:503});
  }
}
