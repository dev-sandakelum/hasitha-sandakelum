"use client";

import { useRefreshKey } from "../useAdminSync";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, CloudUpload, Images, Star, Trash2 } from "lucide-react";
import { useImageUpload } from "../ImageUpload";
import {
  captionLimit,
  endpoint,
  photoUrl,
  type Memory,
  type Update,
} from "./model";
import admin from "../admin.module.css";
import s from "./manager.module.css";
import {adminJson} from "../errors/issues";

type Action = Update | "delete" | "permanent";

async function request<T>(url: string, options?: RequestInit,retry?:()=>void): Promise<T> {
  return adminJson(url, {
    ...options,
    headers: { "X-PersonalHQ": "1", "Content-Type": "application/json" },
  },{area:"Memories",operation:options?.method==="DELETE"?"Remove photo":options?.method?"Update photo":"Load photos",
    write:!!options?.method,retry,valid:options?.method==="DELETE"?v=>v.ok===true:Array.isArray});
}

function MemoryCard({
  memory,
  center,
  busy,
  onChange,
}: {
  memory: Memory;
  center: boolean;
  busy: boolean;
  onChange: (action: Action, caption: string) => void;
}) {
  const [draft, setCaption] = useState<string>();
  const caption = draft ?? memory.caption;
  if (draft === memory.caption) setCaption(undefined);
  const [options, setOptions] = useState(false);
  const hidden = memory.visibility === "hidden";
  const deleting = memory.visibility === "deleting";
  const published = !!memory.published_at;
  const dirty = caption.trim() !== memory.caption;
  if (deleting)
    return (
      <article className={s.card}>
        <div className={s.body}>
          <strong>Deletion incomplete</strong>
          <p>{memory.caption || "Uncaptioned photo"}</p>
          <button
            disabled={busy}
            onClick={() => onChange("permanent", caption)}
          >
            Retry permanent deletion
          </button>
        </div>
      </article>
    );
  return (
    <article className={s.card}>
      <div className={s.preview}>
        <Image
          src={photoUrl(memory.id, true)}
          fill
          unoptimized
          alt={memory.caption || "Draft photo"}
        />
      </div>
      <div className={s.body}>
        <div className={s.status}>
          <span data-live={published && !hidden}>
            {hidden ? "Hidden" : published ? "Published" : "Draft"}
          </span>
          {published && !hidden && (
            <button
              type="button"
              title="Place this photo in the center of the gallery"
              disabled={busy || center}
              onClick={() => onChange("feature", caption)}
            >
              <Star fill={center ? "currentColor" : "none"} />
              {center ? "Center photo" : "Set as center"}
            </button>
          )}
        </div>
        <label>
          Caption
          <textarea
            rows={2}
            maxLength={captionLimit}
            placeholder="Describe this moment…"
            value={caption}
            disabled={busy}
            onChange={(e) => setCaption(e.target.value)}
          />
        </label>
        <div className={s.actions}>
          <button
            type="button"
            aria-label="Removal options"
            title="Removal options"
            aria-expanded={options}
            disabled={busy}
            onClick={() => setOptions(!options)}
          >
            <Trash2 />
          </button>
          {dirty && (
            <button
              type="button"
              disabled={busy || !caption.trim()}
              className={published ? admin.primary : ""}
              onClick={() => onChange("save", caption.trim())}
            >
              Save
            </button>
          )}
          {published ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onChange(hidden ? "unhide" : "hide", caption)}
            >
              {hidden ? "Unhide" : "Hide"}
            </button>
          ) : (
            <button
              type="button"
              className={admin.primary}
              disabled={busy || !caption.trim()}
              onClick={() => onChange("publish", caption.trim())}
            >
              Publish
            </button>
          )}
        </div>
        {options && (
          <div className={s.removal}>
            <button disabled={busy} onClick={() => onChange("delete", caption)}>
              Remove from gallery
            </button>
            <small>Keep both files in Cloudflare R2.</small>
            <button
              disabled={busy}
              onClick={() => onChange("permanent", caption)}
            >
              Delete permanently
            </button>
            <small>Erase the entry, original and thumbnail.</small>
          </div>
        )}
      </div>
    </article>
  );
}

export default function MemoryManager() {
  const [memories, setMemories] = useState<Memory[]>();
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const { uploadImage, indicator } = useImageUpload();

  const revision = useRefreshKey("Memories");
  useEffect(() => {
    if (busy) return;
    const controller = new AbortController();
    function load(){request<Memory[]>(endpoint, { signal: controller.signal },load)
      .then(rows=>{if(!controller.signal.aborted){setMemories(rows);setLoadError("")}})
      .catch((e) => {
        if (!controller.signal.aborted) setLoadError(e.message);
      });
    }
    load();
    return () => controller.abort();
  }, [revision,busy]);

  async function upload(files: File[]) {
    if (!files.length || busy) return;
    setBusy(true);
    setError("");
    const errors: string[] = [];
    for (const file of files) {
      try {
        const id = await uploadImage(endpoint, file, "key");
        setMemories((list) => [
          {
            id,
            caption: "",
            published_at: null,
            featured_at: null,
            visibility: "normal",
          },
          ...(list ?? []),
        ]);
      } catch (e) {
        errors.push(
          file.name +
            " — " +
            (e instanceof Error ? e.message : "Upload failed."),
        );
      }
    }
    setError(errors.join("\n"));
    setBusy(false);
  }

  async function change(id: string, action: Action, caption: string) {
    const permanent = action === "permanent";
    if (
      permanent &&
      !window.confirm(
        "Permanently delete this memory, its original and thumbnail from Cloudflare R2? This cannot be undone.",
      )
    )
      return;
    if (
      action === "delete" &&
      !window.confirm(
        "Remove this photo and its caption from the gallery? The original and thumbnail will stay in storage.",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      if (action === "delete" || permanent) {
        await request(photoUrl(id) + (permanent ? "&permanent=true" : ""), {
          method: "DELETE",
        });
        setMemories((list) => list?.filter((item) => item.id !== id));
      } else {
        const updated = await request<Memory[]>(photoUrl(id), {
          method: "PATCH",
          body: JSON.stringify({ action, caption }),
        });
        setMemories(updated);
      }
    } catch (e) {
      if (permanent)
        await request<Memory[]>(endpoint)
          .then(setMemories)
          .catch(() => {});
      setError(
        e instanceof Error ? e.message : "Could not update the gallery.",
      );
    } finally {
      setBusy(false);
    }
  }

  const live =
    memories?.filter(
      (item) => item.published_at && item.visibility === "normal",
    ) ?? [];
  const drafts =
    memories?.filter(
      (item) => !item.published_at && item.visibility === "normal",
    ) ?? [];
  const hidden = memories?.filter((item) => item.visibility === "hidden") ?? [];
  const pending =
    memories?.filter((item) => item.visibility === "deleting") ?? [];
  return (
    <section className={s.manager}>
      <header className={admin.bar}>
        <div>
          <h1>Speaker memories</h1>
          <p>
            Upload photos from your talks and choose which ones appear on the
            homepage.
          </p>
        </div>
        {live.length > 0 && (
          <a href="/#memories" target="_blank" rel="noopener">
            View gallery <ArrowUpRight />
          </a>
        )}
      </header>
      {memories && (
        <>
          <input
            ref={picker}
            hidden
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              void upload(Array.from(e.target.files ?? []));
              e.target.value = "";
            }}
          />
          <button
            type="button"
            className={s.drop}
            disabled={busy}
            data-dragging={dragging}
            onClick={() => picker.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void upload(Array.from(e.dataTransfer.files));
            }}
          >
            <CloudUpload />
            <span>
              <strong>Choose photos</strong> or drop them here
            </span>
            <small>JPEG, PNG or WebP · Up to 4 MB each</small>
          </button>
          {indicator}
        </>
      )}
      {(error || loadError) && <p role="alert">{error || loadError}</p>}
      {!memories &&
        (loadError ? (
          <a href="#settings">Open Settings</a>
        ) : (
          <p role="status">Loading photos…</p>
        ))}
      {memories && (
        <>
          <div className={s.summary}>
            <Images />
            {live.length} published · {hidden.length} hidden · {drafts.length}{" "}
            {drafts.length === 1 ? "draft" : "drafts"}
          </div>
          {!live.length && (
            <p>
              Publish or unhide a photo to show the gallery on the homepage.
            </p>
          )}
          <div className={s.grid}>
            {[...pending, ...drafts, ...live, ...hidden].map((memory) => (
              <MemoryCard
                key={memory.id}
                memory={memory}
                center={memory === live[0] && !!memory.featured_at}
                busy={busy}
                onChange={(action, caption) =>
                  change(memory.id, action, caption)
                }
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
