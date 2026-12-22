import { NextRequest } from "next/server";
import { authorized } from "@/app/admin/owner";
import { decodeUpload } from "@/app/admin/imageObject";
import { putImage } from "@/lib/r2";

export async function POST(req: NextRequest) {
  if (!authorized(req)) return new Response(null, { status: 401 });
  const bytes = await decodeUpload(req);
  if (bytes instanceof Response) return bytes;
  const id = crypto.randomUUID();
  try {
    await putImage("bdposts", id, bytes);
    return Response.json({ key: "bdposts/" + id + ".webp" }, { status: 201 });
  } catch {
    return Response.json({ error: "Image upload failed." }, { status: 502 });
  }
}
