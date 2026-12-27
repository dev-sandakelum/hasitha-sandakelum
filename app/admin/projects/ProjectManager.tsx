"use client";
import { useRefreshKey } from "../useAdminSync";
import { useEffect, useState } from "react";
import Image from "next/image";
import { Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import {
  coverSrc,
  projectDocument,
  type Project,
  type ProjectLink,
} from "./model";
import Directory from "./Directory";
import { useImageUpload } from "../ImageUpload";
import s from "./projects.module.css";
import { adminJson } from "../errors/issues";

type Collection = { items: Project[]; links: ProjectLink[]; version: string };
async function request(
  data?: Collection,
  recover?: () => void,
): Promise<Collection> {
  return adminJson(
    "/admin/projects",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-PersonalHQ": "1" },
      body: JSON.stringify(
        data
          ? {
              document: { items: data.items, links: data.links },
              version: data.version,
            }
          : { load: true },
      ),
    },
    {
      area: "Projects",
      operation: data ? "Save" : "Load",
      write: !!data,
      retry: data ? undefined : recover,
      review: data ? recover : undefined,
      valid: (v) =>
        Array.isArray(v.items) &&
        Array.isArray(v.links) &&
        typeof v.version === "string",
    },
  );
}
export default function ProjectManager() {
  const [data, set] = useState<Collection>();
  const [draft, edit] = useState<Project>();
  const [directory, show] = useState(false);
  const [link, change] = useState<ProjectLink>();
  const [latest, compare] = useState<Collection>();
  const [busy, wait] = useState(false);
  const [error, report] = useState("");
  const [loadError, setLoadError] = useState("");
  const { uploadImage, indicator } = useImageUpload();
  const revision = useRefreshKey("Projects");
  const paused = !!draft || !!link || busy;
  useEffect(() => {
    if (paused) return;
    let active = true;
    function load() {
      request(undefined, load)
        .then((d) => {
          if (active) {
            set(old => old?.version === d.version ? old : d);
            setLoadError("");
          }
        })
        .catch((e) => {
          if (active) setLoadError(e.message);
        });
    }
    load();
    return () => {
      active = false;
    };
  }, [revision, paused, directory]);
  async function review() {
    wait(true);
    try {
      const current = await request(undefined, review);
      if (draft || link) compare(current);
      else set(current);
      report("");
    } catch (e) {
      report((e as Error).message);
    } finally {
      wait(false);
    }
  }
  async function save(items: Project[], links = data?.links) {
    if (!data || busy) return;
    const parsed = projectDocument.safeParse({ items, links });
    if (!parsed.success) {
      report(
        "Check the fields and remove duplicate URLs within the same project.",
      );
      return;
    }
    wait(true);
    report("");
    try {
      set(await request({ ...parsed.data, version: data.version }, review));
      edit(undefined);
      change(undefined);
      compare(undefined);
    } catch (e) {
      report((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const rows = data?.items ?? [];
  const existing = rows.some((p) => p.id === draft?.id);
  const remote = latest?.items.find((p) => p.id === draft?.id);
  const remoteLink = latest?.links.find((item) => item.id === link?.id);
  return (
    <section className={s.manager}>
      <header>
        <div>
          <h1>Projects</h1>
          <p>
            {data
              ? rows.filter((p) => p.visible).length +
                " visible · " +
                rows.length +
                " total"
              : "Featured work"}
          </p>
        </div>
        {directory
          ? !link && (
              <button
                className={s.primary}
                disabled={!data || busy}
                onClick={() =>
                  change({
                    id: crypto.randomUUID(),
                    projectId: null,
                    name: "",
                    label: "",
                    url: "",
                  })
                }
              >
                <Plus />
                Add link
              </button>
            )
          : !draft && (
              <button
                className={s.primary}
                disabled={!data || busy}
                onClick={() =>
                  edit({
                    id: crypto.randomUUID(),
                    name: "",
                    stack: "",
                    description: "",
                    details: "",
                    cover: "",
                    url: "",
                    visible: false,
                  })
                }
              >
                <Plus />
                Add project
              </button>
            )}
      </header>
      <nav aria-label="Project sections" className={s.tabs}>
        {["Projects", "Links"].map((label, i) => (
          <button
            key={label}
            disabled={busy}
            aria-pressed={directory === !!i}
            onClick={() => {
              if (
                directory === !!i ||
                ((draft || link) && !confirm("Discard unsaved edits?"))
              )
                return;
              if (latest) set(latest);
              compare(undefined);
              edit(undefined);
              change(undefined);
              if (data) report("");
              show(!!i);
            }}
          >
            {label}
          </button>
        ))}
      </nav>
      {(error || loadError) && (
        <p role="alert">
          {error || loadError}{" "}
          {!data && <button onClick={() => location.reload()}>Retry</button>}
        </p>
      )}
      {latest && (
        <section className={s.compare}>
          <strong>Latest saved version</strong>
          {link ? (
            <p>{remoteLink ? remoteLink.label + " · " + remoteLink.url : "This link isn’t in the latest list."}</p>
          ) : remote ? (
            <>
              <p>
                {remote.name} · {remote.visible ? "Visible" : "Hidden"} ·{" "}
                {remote.stack}
              </p>
              <p>{remote.description}</p>
              <p>{remote.details}</p>
              <p>{remote.url}</p>
              {remote.cover && (
                <Image
                  unoptimized
                  width={160}
                  height={80}
                  alt="Saved cover"
                  src={coverSrc(remote.cover)}
                />
              )}
            </>
          ) : (
            <p>This project isn’t in the latest list.</p>
          )}
          <button
            onClick={() => {
              set(latest);
              compare(undefined);
            }}
          >
            Keep my draft and update the list
          </button>
        </section>
      )}
      {directory ? (
        data ? (
          <Directory
            items={rows}
            links={data.links}
            busy={busy}
            draft={link}
            edit={(v) => {
              change(v);
              report("");
            }}
            save={(links) => save(rows, links)}
          />
        ) : (
          !error && !loadError && <p>Loading links…</p>
        )
      ) : draft ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save(
              existing
                ? rows.map((p) => (p.id === draft.id ? draft : p))
                : [draft, ...rows],
            );
          }}
        >
          <fieldset disabled={busy}>
            <legend>{existing ? "Edit project" : "New project"}</legend>
            <label>
              Name
              <input
                required
                maxLength={100}
                value={draft.name}
                onChange={(e) => edit({ ...draft, name: e.target.value })}
              />
            </label>
            <label>
              Technologies
              <input
                maxLength={180}
                value={draft.stack}
                onChange={(e) => edit({ ...draft, stack: e.target.value })}
              />
            </label>
            <label>
              Card summary
              <textarea
                required
                maxLength={500}
                value={draft.description}
                onChange={(e) =>
                  edit({ ...draft, description: e.target.value })
                }
              />
            </label>
            <label>
              Project details
              <textarea
                rows={4}
                maxLength={4000}
                value={draft.details}
                onChange={(e) => edit({ ...draft, details: e.target.value })}
              />
            </label>
            <label>
              Project link
              <input
                type="url"
                placeholder="https://"
                value={draft.url}
                onChange={(e) => edit({ ...draft, url: e.target.value })}
              />
            </label>
            <label>
              Cover · JPEG, PNG or WebP up to 4 MB
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  e.target.value = "";
                  wait(true);
                  report("");
                  try {
                    const cover = await uploadImage(
                      "/admin/projects/image",
                      file,
                      "key",
                    );
                    edit({ ...draft, cover });
                  } catch (e) {
                    report((e as Error).message);
                  } finally {
                    wait(false);
                  }
                }}
              />
            </label>
            {indicator}
            {draft.cover && (
              <div>
                <Image
                  unoptimized
                  alt=""
                  width={160}
                  height={80}
                  src={coverSrc(draft.cover)}
                />
                <button
                  type="button"
                  onClick={() => edit({ ...draft, cover: "" })}
                >
                  Remove cover
                </button>
              </div>
            )}
            <label>
              <input
                type="checkbox"
                checked={draft.visible}
                onChange={(e) => edit({ ...draft, visible: e.target.checked })}
              />{" "}
              Show on homepage
            </label>
            <div>
              <button
                type="button"
                onClick={() => {
                  if (latest) set(latest);
                  compare(undefined);
                  edit(undefined);
                  report("");
                }}
              >
                Cancel
              </button>
              <button disabled={!!latest} className={s.primary}>
                Save project
              </button>
            </div>
          </fieldset>
        </form>
      ) : (
        <>
          {!data && !error && !loadError && <p>Loading projects…</p>}
          {data && !rows.length && <p>No projects yet.</p>}
          {rows.map((p) => (
            <article key={p.id}>
              {p.cover && (
                <Image
                  unoptimized
                  alt=""
                  width={108}
                  height={58}
                  src={coverSrc(p.cover)}
                />
              )}
              <div>
                <strong>{p.name}</strong>
                <p>
                  {p.visible ? "Visible" : "Hidden"} {p.stack && "· " + p.stack}
                </p>
              </div>
              <button
                disabled={busy}
                onClick={() =>
                  save(
                    rows.map((r) =>
                      r.id === p.id ? { ...p, visible: !p.visible } : r,
                    ),
                  )
                }
              >
                {p.visible ? <EyeOff /> : <Eye />}
                {p.visible ? "Hide" : "Show"}
              </button>
              <button
                disabled={busy}
                aria-label={"Edit " + p.name}
                onClick={() => edit(p)}
              >
                <Pencil />
              </button>
              <button
                disabled={busy}
                aria-label={"Remove " + p.name}
                onClick={() => {
                  if (confirm("Remove " + p.name + " permanently?"))
                    void save(rows.filter((r) => r.id !== p.id));
                }}
              >
                <Trash2 />
              </button>
            </article>
          ))}
        </>
      )}
    </section>
  );
}
