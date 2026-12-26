import "server-only";
import sharp from "sharp";
import { NextRequest, NextResponse } from "next/server";
import { maxBytes } from "../blogs/images";
const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });
export function imageObject(
  bucket: "blog-images" | "feedback-images" | "speaker-memories",
  key: string,
  body?: Uint8Array<ArrayBuffer>,
) {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw Error();
  return fetch(
    new URL(
      "/storage/v1/object/" + bucket + "/" + key + ".webp",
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

export async function decodeUpload(req: NextRequest | File) {
  if (("headers" in req ? Number(req.headers.get("content-length")) : req.size) > maxBytes)
    return fail("Choose an image up to 4 MB.", 413);
  let bytes;
  try {
    const input = await req.arrayBuffer();
    if (!input.byteLength || input.byteLength > maxBytes)
      return fail("Choose an image up to 4 MB.", 413);
    const image = sharp(input, { limitInputPixels: 40000000 });
    const { format } = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(format))
      return fail("Choose a JPEG, PNG or WebP image.",415);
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
      "Could not read this image. Try a different JPEG, PNG or WebP.",415,
    );
  }

  return new Uint8Array(bytes);
}
