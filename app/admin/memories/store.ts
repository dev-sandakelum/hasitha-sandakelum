import "server-only";
import sharp from "sharp";
import { deleteSpeakerImages, getImage, putImage } from "@/lib/r2";
import { request } from "../../feedback/store";
import { imageObject } from "../imageObject";
import type { Memory, Photo, Update } from "./model";

const folder = "speaker-memories";
const table = "speaker_memories";
const order =
  "order=featured_at.desc.nullslast,published_at.desc.nullslast,created_at.desc,id.desc";
const published = "published_at=not.is.null&visibility=eq.normal";

export function publicPhotos() {
  return request<Photo[]>(
    table + "?select=id,caption&" + published + "&" + order,
  );
}

export function listMemories() {
  return request<Memory[]>(
    table + "?select=id,caption,published_at,featured_at,visibility&" + order,
  );
}

export async function readPhoto(
  id: string,
  thumbnail: boolean,
  owner: boolean,
) {
  const [row] = await request<{ id: string }[]>(
    table + "?select=id&id=eq." + id + (owner ? "" : "&" + published),
  );
  if (!row) return null;
  const key = thumbnail ? id + "-thumb" : id;
  return (await getImage(folder, key)) ?? imageObject(folder, key);
}

export async function uploadMemory(bytes: Uint8Array<ArrayBuffer>) {
  const id = crypto.randomUUID();
  const thumb = await sharp(bytes)
    .resize({
      width: 800,
      height: 1100,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 80 })
    .toBuffer();
  await Promise.all([
    putImage(folder, id, bytes),
    putImage(folder, id + "-thumb", thumb),
  ]);
  await request(table, "POST", { id });
  return id;
}

export async function updateMemory(
  id: string,
  action: Update,
  caption: string,
) {
  const path = table + "?id=eq." + id;
  const now = new Date().toISOString();
  const fields = {
    hide: { visibility: "hidden" },
    unhide: { visibility: "normal" },
    feature: { featured_at: now },
    unpublish: { published_at: null, featured_at: null },
    publish: { caption, published_at: now },
    save: { caption },
  };
  const [updated] = await request<Memory[]>(
    path +
      "&" +
      (action === "feature" || action === "hide"
        ? published
        : action === "unhide"
          ? "visibility=eq.hidden"
          : action === "save"
            ? "visibility=neq.deleting"
            : "visibility=eq.normal"),
    "PATCH",
    fields[action],
  );
  return updated;
}

export async function deleteMemory(id: string, permanent: boolean) {
  const path = table + "?id=eq." + id;
  if (permanent) {
    // Keep a private, retryable record until both R2 deletions succeed.
    const [row] = await request<Memory[]>(path, "PATCH", {
      visibility: "deleting",
      published_at: null,
      featured_at: null,
    });
    if (!row) return;
    await deleteSpeakerImages(id);
  }
  await request(
    path + (permanent ? "&visibility=eq.deleting" : "&visibility=neq.deleting"),
    "DELETE",
  );
}
