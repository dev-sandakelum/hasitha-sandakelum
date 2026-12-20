import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { authorized, ownerSession } from "../owner";
import { published, validId } from "../../blogs/store";
import { maxBytes, imagePath } from "../../blogs/images";
import { request } from "../../feedback/store";

const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });
function object(key: string, body?: Uint8Array<ArrayBuffer>) {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw Error();
  return fetch(
    new URL(
      "/storage/v1/object/blog-images/" + key + ".webp",
      process.env.NEXT_PUBLIC_SUPABASE_URL,
    ),
    {
      method: body ? "POST" : "GET",
      body,
      headers: { apikey: secret, "Content-Type": "image/webp" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    },
  );
}
export async function POST(req: NextRequest) {
  if (!authorized(req)) return fail("Sign in through Settings.", 401);
  const id = req.nextUrl.searchParams.get("post");
  if (!validId(id)) return fail("Invalid post.");
  if (Number(req.headers.get("content-length")) > maxBytes)
    return fail("Choose an image up to 4 MB.", 413);
  let bytes;
  try {
    const input = await req.arrayBuffer();
    if (!input.byteLength || input.byteLength > maxBytes)
      return fail("Choose an image up to 4 MB.", 413);
    const image = sharp(input, { limitInputPixels: 40000000 });
    const { format } = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(format))
      return fail("Choose a JPEG, PNG or WebP image.");
    bytes = await image
      .rotate()
      .resize({
        width: 2400,
        height: 2400,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 88 })
      .toBuffer();
    if (bytes.length > maxBytes) return fail("Try a smaller image.", 413);
  } catch {
    return fail(
      "Could not read this image. Try a different JPEG, PNG or WebP.",
    );
  }
  try {
    const [post] = await request<{ id: string }[]>(
      "blog_posts?select=id&id=eq." + id,
    );
    if (!post) return fail("Save the draft before uploading.", 404);
    const name = crypto.randomUUID();
    const result = await object(id + "/" + name, new Uint8Array(bytes));
    if (!result.ok) throw Error();
    return NextResponse.json({ src: imagePath(id, name) });
  } catch {
    return fail("Image upload failed. Please retry.", 502);
  }
}
export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get("key") ?? "";
  const [id, name] = key.split("/");
  if (!validId(id) || !validId(name) || key !== id + "/" + name)
    return fail("Not found", 404);
  try {
    if (!ownerSession(req)) {
      const [post] = await published(id, 1);
      const src = imagePath(id, name);
      if (!post || (post.cover !== src && !post.body.includes(src)))
        return fail("Not found", 404);
    }
    const res = await object(key);
    if (!res.ok) return fail("Not found", 404);
    return new Response(res.body, {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return fail("Image unavailable", 502);
  }
}
