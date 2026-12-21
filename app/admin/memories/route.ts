import { NextRequest, NextResponse } from "next/server";
import { validId } from "../../blogs/store";
import { authorized, ownerSession } from "../owner";
import { decodeUpload } from "../imageObject";
import { captionLimit, updates } from "./model";
import {
  deleteMemory,
  listMemories,
  readPhoto,
  updateMemory,
  uploadMemory,
} from "./store";

const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });
const signIn = () => fail("Sign in through Settings to manage memories.", 401);

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const id = params.get("id");
  try {
    if (id === null) {
      if (!authorized(req)) return signIn();
      return NextResponse.json(await listMemories(), {
        headers: { "Cache-Control": "private, no-store" },
      });
    }
    if (!validId(id)) return fail("Photo not found.", 404);
    const image = await readPhoto(
      id,
      params.get("thumb") === "1",
      ownerSession(req),
    );
    if (!image?.ok) return fail("Photo not found.", 404);
    return new Response(image.body, {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return fail("Could not load speaker memories. Please retry.", 502);
  }
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) return signIn();
  const bytes = await decodeUpload(req);
  if (bytes instanceof Response) return bytes;
  try {
    return NextResponse.json(
      { key: await uploadMemory(bytes) },
      { status: 201 },
    );
  } catch {
    return fail("Photo upload failed. Please retry.", 502);
  }
}

export async function PATCH(req: NextRequest) {
  if (!authorized(req)) return signIn();
  const id = req.nextUrl.searchParams.get("id");
  const body = await req.json().catch(() => null);
  const action = body?.action;
  if (!validId(id) || !updates.includes(action))
    return fail("Invalid photo or action.");
  const caption = typeof body.caption === "string" ? body.caption.trim() : "";
  if (
    (action === "save" || action === "publish") &&
    (!caption || caption.length > captionLimit)
  )
    return fail("Write a caption of up to " + captionLimit + " characters.");
  try {
    if (!(await updateMemory(id, action, caption)))
      return fail("Photo unavailable. Refresh the page and try again.", 404);
    return NextResponse.json(await listMemories());
  } catch {
    return fail("Could not update the photo. Please retry.", 502);
  }
}

export async function DELETE(req: NextRequest) {
  if (!authorized(req)) return signIn();
  const id = req.nextUrl.searchParams.get("id");
  if (!validId(id)) return fail("Invalid photo.");
  try {
    await deleteMemory(
      id,
      req.nextUrl.searchParams.get("permanent") === "true",
    );
    return NextResponse.json({ ok: true });
  } catch {
    return fail("Could not remove the gallery entry. Refresh and retry.", 502);
  }
}
