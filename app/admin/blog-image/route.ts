import { NextRequest, NextResponse } from "next/server";
import { getImage, putImage } from "@/lib/r2";
import { decodeUpload, imageObject } from "../imageObject";
import { authorized, ownerSession } from "../owner";
import { published, validId } from "../../blogs/store";
import { imagePath } from "../../blogs/images";
import { request } from "../../feedback/store";

const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });
export async function POST(req: NextRequest) {
  if (!authorized(req)) return fail("Sign in through Settings.", 401);
  const id = req.nextUrl.searchParams.get("post");
  if (!validId(id)) return fail("Invalid post.");
  const bytes = await decodeUpload(req);
  if (bytes instanceof Response) return bytes;
  try {
    const [post] = await request<{ id: string }[]>(
      "blog_posts?select=id&id=eq." + id,
    );
    if (!post) return fail("Save the draft before uploading.", 404);
    const name = crypto.randomUUID();
    await putImage("blog-images", id + "/" + name, bytes);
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
    // Older posts keep their original URLs and Supabase objects.
    const res =
      (await getImage("blog-images", key)) ??
      (await imageObject("blog-images", key));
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
