"use client";

import { useRefreshKey } from "../useAdminSync";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ImagePlus, Images, LoaderCircle } from "lucide-react";
import type { BDPostView } from "./model";
import s from "./bd4.module.css";
import {adminJson,report} from "../errors/issues";

async function api(path: string, options: RequestInit = {},refresh?:()=>void) {
  const upload=path==="upload-bdpost-image";
  return adminJson("/api/" + path, {
    ...options,
    cache: "no-store",
    headers: { "X-PersonalHQ": "1", ...options.headers },
  },{area:"BD4",operation:upload?"Upload image":options.method?"Save post":"Load posts",write:!!options.method,
    background:!options.method,retry:refresh,review:refresh,
    valid:upload?v=>typeof v.key==="string":options.method?v=>typeof v.added==="boolean":Array.isArray});
}

export default function Posts() {
  const [groups, setGroups] = useState<BDPostView[]>();
  const [error, setError] = useState("");
  const [message, notify] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, refresh] = useState(0);
  const changes = useRefreshKey("BD4");
  const uploaded = useRef<string>("");
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const rows = await api("bdposts", { signal: controller.signal },()=>refresh(n=>n+1));
        if (!controller.signal.aborted) {
          setGroups(rows);
          setError("");
        }
      } catch (e) {
        if (!controller.signal.aborted) setError((e as Error).message);
      }
    }
    load();
    const timer = window.setInterval(
      () => refresh((n) => n + 1),
      8 * 60 * 1000,
    );
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [revision,changes]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    notify("");
    try {
      if (!uploaded.current) {
        const result = await api("upload-bdpost-image", {
          method: "POST",
          body: data.get("file") as File,
        });
        uploaded.current = result.key;
      }
      await api("bdposts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: data.get("date"),
          time: data.get("time"),
          img: uploaded.current,
        }),
      },()=>refresh(n=>n+1));
      uploaded.current = "";
      form.reset();
      notify("Post saved.");
      refresh((n) => n + 1);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form onSubmit={save}>
        <fieldset className={s.compose} disabled={busy}>
          <label>
            Date
            <input name="date" type="date" required />
          </label>
          <label>
            Time
            <input name="time" type="time" required />
          </label>
          <label>
            Image · JPEG, PNG or WebP up to 4 MB
            <input
              name="file"
              type="file"
              required
              accept="image/jpeg,image/png,image/webp"
              onChange={() => {
                uploaded.current = "";
                notify("");
              }}
            />
          </label>
          <button>
            {busy ? <LoaderCircle /> : <ImagePlus />}
            {busy ? "Saving…" : "Add post"}
          </button>
        </fieldset>
        <p role="status">{message}</p>
      </form>
      {error ? (
        <div role="alert">
          {error}
          <button onClick={() => refresh((n) => n + 1)}>Retry</button>
        </div>
      ) : !groups ? (
        <p role="status">Loading posts…</p>
      ) : !groups.length ? (
        <div className={s.empty}>
          <Images />
          No posts yet
        </div>
      ) : null}
      {groups?.map((group) => (
        <section key={group.date}>
          <h3>
            <time dateTime={group.date}>
              {new Date(group.date).toLocaleDateString("en-GB", {
                dateStyle: "long",
                timeZone: "UTC",
              })}
            </time>
          </h3>
          <div className={s.grid}>
            {group.posts.map((post) => (
              <article key={post.img + post.time}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className={s.postImage}
                  referrerPolicy="no-referrer"
                  src={post.url}
                  alt={`BD4 post for ${group.date} at ${post.time}`}
                  onError={() => {
                    setError("Some images couldn’t be loaded.");
                    report({area:"BD4",operation:"Load images",background:true,retry:()=>refresh(n=>n+1)},"ADM-NET-003");
                  }}
                />
                <time dateTime={post.time}>{post.time}</time>
              </article>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
