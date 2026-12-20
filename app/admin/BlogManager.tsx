"use client";
import { useState, useEffect } from "react";
import Article from "../blogs/Article";
import type { Post } from "../blogs/store";
import s from "../blogs/blog.module.css";
import admin from "./admin.module.css";

async function api<T>(action: string, post?: Partial<Post>): Promise<T> {
  const res = await fetch("/admin/sources", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-PersonalHQ": "1" },
    body: JSON.stringify({ action: "blog-" + action, post }),
  });
  const data = await res.json();
  if (!res.ok || data.error)
    throw Error(
      res.status === 401
        ? "Sign in through Settings to manage posts."
        : data.error || "Request failed.",
    );
  return data;
}
export default function BlogManager() {
  const [posts, list] = useState<Post[] | null>(null);
  const [post, edit] = useState<Post | null>(null);
  const [preview, show] = useState(false);
  const [message, notify] = useState("");
  const [busy, wait] = useState(false);
  const [dirty, change] = useState(false);
  useEffect(() => {
    api<Post[]>("list")
      .then(list)
      .catch((e) => notify(e.message));
  }, []);
  async function run(task: () => Promise<void>) {
    wait(true);
    notify("");
    try {
      await task();
    } catch (e) {
      notify(
        e instanceof Error ? e.message : "Connection failed. Please retry.",
      );
    } finally {
      wait(false);
    }
  }
  function open(id: string, preview = false) {
    void run(async () => {
      const data = await api<Post>("read", { id });
      edit(data);
      show(preview);
      change(false);
    });
  }
  function save(data: Post, status: Post["status"]) {
    void run(async () => {
      const saved = await api<Post>("save", { ...data, status });
      edit(saved);
      change(false);
      list((old) => [saved, ...(old ?? []).filter((x) => x.id !== saved.id)]);
      notify(
        status === "published" ? "Published successfully." : "Draft saved.",
      );
    });
  }
  function create() {
    const draft: Post = {
      id: crypto.randomUUID(),
      title: "",
      body: "",
      summary: "",
      cover: "",
      author: "",
      published_at: null,
      status: "draft",
      updated_at: "",
    };
    edit(draft);
    show(false);
    save(draft, "draft");
  }
  const link = "/blogs?id=" + post?.id;
  return (
    <section className={s.manager}>
      <header className={s.row}>
        <h1>{post ? "Quick write" : "Blogs"}</h1>
        {post ? (
          <button
            disabled={busy}
            onClick={() => {
              if (!dirty || confirm("Discard unsaved changes?")) {
                edit(null);
                notify("");
              }
            }}
          >
            All posts
          </button>
        ) : (
          posts && (
            <button disabled={busy} className={admin.primary} onClick={create}>
              + New post
            </button>
          )
        )}
      </header>
      <p role="status">{message}</p>
      {!posts ? (
        <a href="#settings">
          {message ? "Open Settings" : "Checking owner access…"}
        </a>
      ) : !post ? (
        <>
          {!posts.length && (
            <p>No posts yet. Select New post to start writing.</p>
          )}
          {posts.map((p) => (
            <div className={s.row} key={p.id}>
              <div>
                <small>{p.status}</small>
                <h2>{p.title || "Untitled draft"}</h2>
              </div>
              <button disabled={busy} onClick={() => open(p.id, true)}>
                Preview
              </button>
              <button disabled={busy} onClick={() => open(p.id)}>
                Edit
              </button>
            </div>
          ))}
        </>
      ) : (
        <>
          {post.status === "published" && (
            <div className={s.row}>
              <a href={link} target="_blank" rel="noreferrer">
                {link}
              </a>
              <button
                onClick={() =>
                  navigator.clipboard.writeText(location.origin + link).then(
                    () => notify("Link copied."),
                    () => notify("Copy the link manually."),
                  )
                }
              >
                Copy link
              </button>
            </div>
          )}
          <fieldset disabled={busy}>
            <div className={s.row}>
              <button onClick={() => show(!preview)}>
                {preview ? "Edit" : "Preview"}
              </button>
              {post.status === "draft" && (
                <button onClick={() => save(post, "draft")}>Save draft</button>
              )}
              <button
                className={admin.primary}
                onClick={() => save(post, "published")}
              >
                {post.status === "published" ? "Publish changes" : "Publish"}
              </button>
            </div>
            {preview ? (
              <Article post={post} />
            ) : (
              <form className={s.editor} onSubmit={(e) => e.preventDefault()}>
                {(["title", "summary", "cover"] as const).map((key) => (
                  <label key={key}>
                    {key === "cover"
                      ? "Cover image URL (optional)"
                      : key === "summary"
                        ? "Summary (optional)"
                        : "Title"}
                    <input
                      value={post[key]}
                      onChange={(e) => {
                        edit({ ...post, [key]: e.target.value });
                        change(true);
                      }}
                    />
                  </label>
                ))}
                <label>
                  Markdown
                  <textarea
                    placeholder="Write or paste Markdown here…"
                    rows={16}
                    value={post.body}
                    onChange={(e) => {
                      edit({ ...post, body: e.target.value });
                      change(true);
                    }}
                  />
                </label>
              </form>
            )}
          </fieldset>
        </>
      )}
    </section>
  );
}
