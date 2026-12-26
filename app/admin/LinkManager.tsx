"use client";
import { useState, useEffect } from "react";
import { ExternalLink, RotateCcw } from "lucide-react";
import {
  catalog,
  defaults,
  keys,
  normalize,
  heroKeys,
  type LinkSettings,
  type Key,
} from "../site-links/model";
import admin from "./admin.module.css";
import s from "./links.module.css";
import {adminJson} from "./errors/issues";

async function request(config?: LinkSettings,retry?:()=>void):Promise<LinkSettings> {
  return adminJson("/admin/sources", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-PersonalHQ": "1" },
    body: JSON.stringify({
      action: config ? "links-save" : "links-list",
      config,
    }),
  },{area:"Links",operation:config?"Save":"Load",write:!!config,retry,valid:v=>keys.every(k=>typeof v[k]==="string")});
}
const groups: Record<string, Key[]> = {
  "Profiles and email": ["github", "linkedin", "youtube", "whatsapp", "x", "instagram", "threads", "email"],
  "Portfolio shortcuts": ["vscode", "microsoft", "viewProjects", "cv"],
  "Site navigation": [
    "home",
    "about",
    "skills",
    "projects",
    "journey",
    "contact",
    "blogs",
    "portfolio",
    "example",
  ],
};
export default function LinkManager() {
  const [links, set] = useState<LinkSettings>();
  const [message, report] = useState("");
  const [busy, wait] = useState(false);
  const [dirty, mark] = useState(false);
  useEffect(() => {
    function load(){request(undefined,load)
      .then(value=>{set(value);report("")})
      .catch((e) => report(e.message));
    }
    load();
  }, []);
  if (!links)
    return (
      <section>
        <header><h1>Links</h1></header>
        {message ? (
          <>
            <p role="alert">{message}</p>
            <a href="#settings">Open Settings</a>
            <button onClick={() => location.reload()}>Retry</button>
          </>
        ) : (
          <p>Loading links…</p>
        )}
      </section>
    );
  const invalid = keys.some((k) => normalize(k, links[k]) === null);
  function update(k: Key, value: string) {
    set((old) => old && { ...old, [k]: value });
    mark(true);
    report("");
  }
  return (
    <form
      className={s.manager}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || invalid) return;
        wait(true);
        try {
          set(await request(links));
          mark(false);
          report("Links saved.");
        } catch {
          report(
            "Save failed. Your edits are still here. Check your session and retry.",
          );
        } finally {
          wait(false);
        }
      }}
    >
      <header className={s.top}>
        <div><h1>Links</h1><p>Manage destinations and homepage visibility</p></div>
        <span role="status">
          {invalid
            ? "Check highlighted links."
            : message || (dirty ? "Unsaved changes" : "")}
        </span>
        <button className={admin.primary} disabled={busy || invalid || !dirty}>
          {busy ? "Saving…" : "Save changes"}
        </button>
      </header>
      <p>
        Turn off “Show in hero” to hide a link only in the homepage intro.
        Clear its address to hide it everywhere.
      </p>
      {Object.entries(groups).map(([title, items]) => (
        <fieldset key={title} disabled={busy}>
          <legend>{title}</legend>
          {items.map((k) => {
            const url = normalize(k, links[k]),
              label = catalog[k][0];
            return (
              <div key={k} className={s.line}>
                <div>
                  <label htmlFor={k}>{label}</label>
                  {heroKeys.includes(k) && (
                    <button
                      type="button"
                      className={s.visibility}
                      role="switch"
                      aria-label={"Show " + label + " in homepage hero"}
                      aria-checked={!links.hiddenInHero?.includes(k)}
                      onClick={() => {
                        const hidden = new Set(links.hiddenInHero);
                        if (hidden.has(k)) hidden.delete(k);
                        else hidden.add(k);
                        set({ ...links, hiddenInHero: [...hidden] });
                        mark(true);
                        report("");
                      }}
                    >
                      Show in hero
                    </button>
                  )}
                </div>
                <div>
                  <input
                    id={k}
                    aria-invalid={url === null}
                    autoComplete="off"
                    value={
                      k === "email"
                        ? links[k].replace(/^mailto:/i, "")
                        : links[k]
                    }
                    placeholder={
                      k === "email"
                        ? "name@example.com"
                          : k === "whatsapp" ? "https://whatsapp.com/channel/…" : defaults[k] || "https://…"
                    }
                    onChange={(e) => update(k, e.target.value)}
                  />
                  {url === null && (
                    <small role="alert">
                      {k === "email"
                        ? "Enter a valid email address."
                        : "Enter a valid HTTPS " +
                          (defaults[k]
                            ? "URL or known site path."
                            : label + " profile URL.")}
                    </small>
                  )}
                </div>
                {url ? (
                  <a
                    aria-label={"Test " + label}
                    title="Open destination"
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink />
                  </a>
                ) : (
                  <small>Hidden</small>
                )}
                <button
                  type="button"
                  onClick={() => update(k, defaults[k])}
                  aria-label={"Reset " + label}
                  title={defaults[k] ? "Restore " + defaults[k] : "Clear"}
                >
                  <RotateCcw />
                </button>
              </div>
            );
          })}
        </fieldset>
      ))}
    </form>
  );
}
