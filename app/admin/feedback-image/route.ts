import { NextRequest, NextResponse } from "next/server";
import { authorized, ownerSession } from "../owner";
import { imageObject, decodeUpload } from "../imageObject";
import { validId } from "../../feedback/model";
import { publicForm } from "../../feedback/store";

export async function POST(req: NextRequest) {
  if (!authorized(req)) return new Response(null, { status: 401 });
  const id = req.nextUrl.searchParams.get("form");
  if (!validId(id)) return new Response(null, { status: 400 });
  const bytes = await decodeUpload(req);
  if (bytes instanceof Response) return bytes;
  const key = crypto.randomUUID();
  const result = await imageObject("feedback-images", id + "/" + key, bytes);
  return result.ok
    ? NextResponse.json({ key })
    : NextResponse.json(
        { error: "Image upload failed. Retry." },
        { status: 502 },
      );
}

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("form");
  const key = req.nextUrl.searchParams.get("key");
  const missing = () => new Response(null, { status: 404 });
  if (!validId(id) || !validId(key)) return missing();
  if (!ownerSession(req)) {
    const current = await publicForm(id);
    if (
      !current ||
      current.closed ||
      !current.form.blocks.some((b) => b.options?.some((o) => o.image === key))
    )
      return missing();
  }
  const file = await imageObject("feedback-images", id + "/" + key);
  if (!file.ok) return missing();
  return new Response(file.body, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
