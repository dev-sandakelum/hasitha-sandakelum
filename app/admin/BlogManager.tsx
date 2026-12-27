"use client";
import { useRefreshKey } from "./useAdminSync";
import { useState, useEffect, useRef } from "react";
import { FileText, PenLine, Eye, Copy } from "lucide-react";
import tools from "./blocks.module.css";
import { uploadedImage } from "../blogs/images";
import { useImageUpload } from "./ImageUpload";
import BlockEditor from "./BlockEditor";
import Article from "../blogs/Article";
import type { Post } from "../blogs/store";
import s from "../blogs/blog.module.css";
import admin from "./admin.module.css";
import {adminJson,report} from "./errors/issues";

async function api<T>(action: string, post?: Partial<Post>,retry?:()=>void): Promise<T> {
  return adminJson("/admin/sources", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-PersonalHQ": "1" },
    body: JSON.stringify({ action: "blog-" + action, post }),
  },{area:"Blogs",operation:action,write:action==="save",retry,valid:action==="list"?Array.isArray:v=>typeof v.id==="string"});
}
const views = { Details: FileText, Editor: PenLine, Preview: Eye };
type View = keyof typeof views;

export default function BlogManager() {
  const { uploadImage, indicator } = useImageUpload();
  const [dock, setDock] = useState<HTMLFieldSetElement | null>(null);
  const [posts, list] = useState<Post[] | null>(null);
  const [post, edit] = useState<Post | null>(null);
  const [view, setView] = useState<View>("Details");
  const documentPane = useRef<HTMLDivElement>(null);
  function show(next: View) {
    setView(next);
    documentPane.current?.scrollTo(0, 0);
  }
  const [message, notify] = useState("");
  const [loadError, setLoadError] = useState("");
  const [busy, wait] = useState(false);
  const [dirty, change] = useState(false);
  const revision = useRefreshKey("Blogs");
  const paused = busy || !!post;
  useEffect(() => {
    if(paused)return;
    let active=true;
    function load(){api<Post[]>("list",undefined,load)
      .then(rows=>{if(active){list(rows);setLoadError("")}})
      .catch((e) => {if(active)setLoadError(e.message)});
    }
    load();
    return ()=>{active=false};
  }, [revision,paused]);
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
      show(preview ? "Preview" : "Editor");
      change(false);
    });
  }
  function save(data: Post, status: Post["status"], fromList = false) {
    const unpublishing = data.status === "published" && status === "draft";
    if (
      unpublishing &&
      !confirm(
        `Unpublish “${data.title || "Untitled"}”? This will hide the article and save ${dirty ? "your edits" : "it"} as a private draft.`,
      )
    )
      return;
    if (
      fromList &&
      !unpublishing &&
      !confirm(`Publish “${data.title || "Untitled"}” for everyone to read?`)
    )
      return;
    void run(async () => {
      // List rows omit the body and cover. Never save a partial article.
      const full = fromList ? await api<Post>("read", { id: data.id }) : data;
      if (full.updated_at !== data.updated_at){
        report({area:"Blogs",operation:"Change visibility"},"ADM-DATA-001");
        throw Error(
          "This post changed elsewhere. Reload before changing visibility.",
        );
      }
      const saved = await api<Post>("save", { ...full, status });
      if (!fromList) edit(saved);
      change(false);
      list((old) => [saved, ...(old ?? []).filter((x) => x.id !== saved.id)]);
      notify(
        unpublishing
          ? "Unpublished and saved as a private draft."
          : status === "published"
            ? "Published successfully."
            : "Draft saved.",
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
    show("Details");
    save(draft, "draft");
  }
  function upload(file: File, inline?: (src: string, alt: string) => void) {
    if (!post) return;
    void run(async () => {
      const src = await uploadImage("/admin/blog-image?post=" + post.id, file, "src");
      if (inline) {
        const alt = file.name
          .replace(/\.[^.]+$/, "")
          .replace(/[^\p{L}\p{N} _-]/gu, "");
        inline(src, alt);
      } else edit({ ...post, cover: src });
      change(true);
      notify("Image uploaded. Save or publish to keep the change.");
    });
  }
  return (
    <div className={s.workspace}>
      {indicator}
      {loadError && <p role="alert">{loadError}</p>}
      {post && (
        <fieldset
          className={s.dock}
          ref={setDock}
          disabled={busy}
          aria-label="Blog tools"
        >
          <div className={tools.palette} role="group" aria-label="Post view">
            {(Object.keys(views) as View[]).map((name) => {
              const Icon = views[name];
              return (
                <button
                  key={name}
                  type="button"
                  aria-label={name}
                  aria-pressed={view === name}
                  onClick={() => show(name)}
                >
                  <Icon aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
      <div className={s.document} ref={documentPane}>
        <section
          className={s.manager}
          data-writing={!!post}
        >
          <header className={s.blogBar}>
            <div><h1>
              {post ? (view === "Details" ? "Post details" : view) : "Blogs"}
            </h1>{!post&&<p>{posts?.length??0} posts · {posts?.filter(p=>p.status==="published").length??0} published</p>}</div>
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
                <button
                  disabled={busy}
                  className={admin.primary}
                  onClick={create}
                >
                  + New post
                </button>
              )
            )}
            {post && (
              <>
                <button disabled={busy} onClick={() => save(post, "draft")}>
                  {post.status === "published" ? "Unpublish" : "Save draft"}
                </button>
                <button
                  disabled={busy}
                  className={admin.primary}
                  onClick={() => save(post, "published")}
                >
                  {post.status === "published" ? "Publish changes" : "Publish"}
                </button>
              </>
            )}
          </header>
          <p role="status">{message}</p>
          {!posts ? (
            <a href="#settings">
              {loadError ? "Open Settings" : "Checking owner access…"}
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
                  {p.status === "published" && (
                    <button
                      title="Copy link"
                      aria-label={"Copy link to " + p.title}
                      onClick={async () => {
                        const url = location.origin + "/blogs?id=" + p.id;
                        try {
                          await navigator.clipboard.writeText(url);
                          notify("Link copied.");
                        } catch {
                          window.prompt("Copy article link", url);
                        }
                      }}
                    >
                      <Copy />
                    </button>
                  )}
                  <button disabled={busy} onClick={() => open(p.id, true)}>
                    Preview
                  </button>
                  <button disabled={busy} onClick={() => open(p.id)}>
                    Edit
                  </button>
                  <button
                    disabled={busy}
                    className={p.status === "draft" ? admin.primary : undefined}
                    onClick={() =>
                      save(
                        p,
                        p.status === "published" ? "draft" : "published",
                        true,
                      )
                    }
                  >
                    {p.status === "published" ? "Unpublish" : "Publish"}
                  </button>
                </div>
              ))}
            </>
          ) : (
            <>
              <fieldset disabled={busy}>
                {view === "Preview" && <Article post={post} />}
                <div hidden={view === "Preview"}>
                  <form
                    className={s.editor}
                    onSubmit={(e) => e.preventDefault()}
                  >
                    {view === "Details" && (
                      <>
                        {(["title", "summary"] as const).map((key) => (
                          <label key={key}>
                            {key === "summary" ? "Summary (optional)" : "Title"}
                            <input
                              value={post[key]}
                              onChange={(e) => {
                                edit({ ...post, [key]: e.target.value });
                                change(true);
                              }}
                            />
                          </label>
                        ))}
                        <div>
                          <strong>Cover image (optional)</strong>
                          {(uploadedImage(post.cover, post.id) ||
                            post.cover.startsWith("https://")) && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              className={s.thumbnail}
                              src={post.cover}
                              alt="Cover preview"
                              referrerPolicy="no-referrer"
                            />
                          )}
                          <div className={s.uploads}>
                            <label>
                              {post.cover ? "Replace cover" : "Upload cover"}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) upload(file);
                                  e.target.value = "";
                                }}
                              />
                            </label>
                            {post.cover && (
                              <button
                                type="button"
                                onClick={() => {
                                  edit({ ...post, cover: "" });
                                  change(true);
                                  notify("");
                                }}
                              >
                                Remove cover
                              </button>
                            )}
                          </div>
                          <small>
                            JPEG, PNG or WebP · Up to 4 MB per image
                          </small>
                          {!uploadedImage(post.cover, post.id) && (
                            <input
                              aria-label="Cover image URL"
                              placeholder="Or paste an HTTPS image URL"
                              value={post.cover}
                              onChange={(e) => {
                                edit({ ...post, cover: e.target.value });
                                change(true);
                              }}
                            />
                          )}
                        </div>
                      </>
                    )}
                    <div hidden={view !== "Editor"}>
                      <BlockEditor
                        dock={view === "Editor" ? dock : null}
                        key={post.id}
                        postId={post.id}
                        body={post.body}
                        upload={upload}
                        onChange={(body) => {
                          edit({ ...post, body });
                          change(true);
                        }}
                      />
                    </div>
                  </form>
                </div>
              </fieldset>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
