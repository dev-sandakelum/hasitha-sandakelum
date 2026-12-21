import "server-only";
import { uploadedImage } from "./images";
import { request } from "../feedback/store";

export type Post = {
  id: string;
  title: string;
  body: string;
  cover: string;
  summary: string;
  status: "published" | "draft";
  author: string;
  updated_at: string;
  published_at: string | null;
};
export const validId = (id: unknown): id is string =>
  typeof id === "string" &&
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id);
const table = "blog_posts?";
export const pageSize = 10;
export function latestPreviews() {
  return request<Pick<Post, "id" | "title" | "cover">[]>(
    table + "status=eq.published&select=id,title,cover&order=published_at.desc,id.desc&limit=6",
  );
}

export function published(id: string | undefined, page: number) {
  if (id !== undefined && !validId(id)) return Promise.resolve([]);
  const filter = id
    ? "id=eq." + id
    : "select=id,title,summary,cover,body,published_at&order=published_at.desc,id.desc&limit=" +
      (pageSize + 1) + "&offset=" + (page - 1) * pageSize;
  return request<Post[]>(table + "status=eq.published&" + filter);
}

// Called only after the signed owner session has been verified.
export async function managePosts(action: string, input: Post) {
  if (action === "blog-list")
    return request<Post[]>(
      table + "select=id,title,status,updated_at&order=updated_at.desc",
    );
  if (!validId(input?.id)) return { error: "Invalid post ID." };
  const path = table + "id=eq." + input.id;
  const [current] = await request<Post[]>(path);
  if (action === "blog-read") return current ?? { error: "Post unavailable." };
  if (action !== "blog-save") return { error: "Unknown action." };
  const { title, body, summary, cover, status } = input;
  if (
    ![title, body, summary, cover].every((v) => typeof v === "string") ||
    !["draft", "published"].includes(status)
  )
    return { error: "Invalid post." };
  if (status === "published" && (!title.trim() || !body.trim()))
    return { error: "Add a title and Markdown body before publishing." };
  if (
    cover &&
    !uploadedImage(cover, input.id) &&
    (!URL.canParse(cover) || new URL(cover).protocol !== "https:")
  )
    return { error: "Use an HTTPS cover image URL." };
  const fields = { title, body, summary, cover, status };
  const matches = (row?: Post) =>
    row && Object.entries(fields).every(([k, v]) => row[k as keyof Post] === v);
  if (matches(current)) return current;
  if ((current?.updated_at ?? "") !== input.updated_at)
    return {
      error:
        "This post changed elsewhere. Copy your edits before reopening it.",
    };
  const now = new Date().toISOString();
  const row = {
    ...fields,
    id: input.id,
    author: "Hasitha Sandakelum",
    updated_at: now,
    published_at:
      status === "published" ? (current?.published_at ?? now) : null,
  };
  try {
    const [saved] = current
      ? await request<Post[]>(
          path + "&updated_at=eq." + encodeURIComponent(current.updated_at),
          "PATCH",
          row,
        )
      : await request<Post[]>("blog_posts", "POST", row);
    if (saved) return saved;
  } catch {
    /* A timed-out write may have committed. */
  }
  const [confirmed] = await request<Post[]>(path);
  return matches(confirmed)
    ? confirmed
    : {
        error:
          "Could not confirm the save. Your edits are still here. Retry to check again.",
      };
}
