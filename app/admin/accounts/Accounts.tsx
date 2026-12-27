"use client";
import { useRefreshKey } from "../useAdminSync";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Pin,
  Plus,
  Settings,
  Search,
  X,
  Network,
  List,
  Trash2,
  Pencil,
} from "lucide-react";
import { adminJson } from "../errors/issues";
import {
  batch,
  inventory,
  key,
  paths,
  relations,
  type Account,
  type Data,
  type Group,
  type Kind,
  type Link,
  type Snapshot,
} from "./model";
import s from "./accounts.module.css";

import Graph from "./Graph";
import ProviderLogo from "./ProviderLogo";
const kinds = Object.keys(relations) as Kind[];
const blank = (group: string, handle = ""): Account => ({
  id: crypto.randomUUID(),
  group,
  handle,
  label: "",
  direct: "Unknown",
  archived: false,
  checked: null,
});
const touches = (l: Link, id: string) => l.from === id || l.to === id;
const other = (l: Link, id: string) => (l.from === id ? l.to : l.from);
const request = (body: object, signal?: AbortSignal): Promise<Snapshot> =>
  adminJson(
    "/admin/accounts",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-PersonalHQ": "1" },
      body: JSON.stringify(body),
      signal,
    },
    {
      area: "Accounts",
      operation: "load" in body ? "Load" : "Save",
      write: !("load" in body),
      valid: (v) => typeof v.version === "string" && Array.isArray(v.accounts),
    },
  );

export default function Accounts({ view }: { view: string }) {
  const [snapshot, set] = useState<Snapshot>(),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  const [query, search] = useState(""),
    [archived, archive] = useState(false),
    [map, showMap] = useState(false),
    [focus, select] = useState("");
  const [edit, open] = useState<Account>(),
    [bulk, paste] = useState(false);
  const settings = view === "accounts/settings",
    gid = view.split("/")[2];
  const tabs = useRef<HTMLElement>(null);
  const [previous, remember] = useState(view);
  if (previous !== view) {
    remember(view);
    search("");
    archive(false);
    showMap(false);
    select("");
    open(undefined);
    paste(false);
  }
  useEffect(() => {
    tabs.current?.querySelector('[aria-current="true"]')?.scrollIntoView({
      block: "nearest", inline: "nearest"
    });
  }, [view, snapshot]);
  const revision = useRefreshKey("Accounts");
  const paused = !!edit || bulk || busy;
  useEffect(() => {
    if (paused) return;
    const controller = new AbortController();
    request({ load: true }, controller.signal)
      .then(data => {
        if (!controller.signal.aborted) {
          set(old => old?.version === data.version ? old : data);
          warn(message => message === "Could not load accounts." ? "" : message);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) warn("Could not load accounts.");
      });
    return () => controller.abort();
  }, [revision, paused, view]);
  if (!snapshot)
    return (
      <p>
        {error || "Loading accounts…"}{" "}
        {error && <button onClick={() => location.reload()}>Reload</button>}
      </p>
    );
  const { accounts, groups, links, version } = snapshot;
  const group = groups.find((g) => g.id === gid);
  const name = (a: Account) =>
    groups.find((g) => g.id === a.group)?.name + " · " + (a.label || a.handle);
  const visible = accounts.filter(
    (a) =>
      (!group || a.group === gid) &&
      a.archived === archived &&
      (name(a) + " " + a.handle)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  async function save(data: Data, onSaved?: () => void) {
    if (busy) return;
    const parsed = inventory.safeParse({
      accounts: data.accounts,
      groups: data.groups,
      links: data.links,
    });
    if (!parsed.success) {
      warn(
        "Check for duplicate names, invalid connections or overlong fields.",
      );
      return;
    }
    wait(true);
    warn("");
    try {
      set(await request({ data: parsed.data, version }));
      open(undefined);
      paste(false);
      onSaved?.();
    } catch {
      warn(
        "Save unconfirmed. Check the latest inventory in a new tab before retrying.",
      );
    } finally {
      wait(false);
    }
  }
  const selected = accounts.find((a) => a.id === focus) ?? visible[0];
  const ordered = [...groups].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned),
  );
  function issue(a: Account) {
    const outgoing = links.filter(
      (l) => l.from === a.id && ["login", "recovery"].includes(l.kind),
    );
    if (outgoing.some((l) => accounts.some((b) => b.id === l.to && b.archived)))
      return "Archived dependency";
    if (outgoing.some((l) => paths(links, a.id, l.kind).has(a.id)))
      return "Circular path";
    if (!outgoing.some((l) => l.kind === "login") && a.direct !== "Yes")
      return "Check sign-in";
  }
  return (
    <section className={s.page}>
      <header>
        <div>
          <h1>Accounts</h1>
          <p>
            {accounts.filter((a) => !a.archived).length} active accounts ·{" "}
            {links.length} connections
          </p>
        </div>
      </header>
      <nav ref={tabs} className={s.tabs} aria-label="Accounts">
        <a href="#accounts" aria-current={view === "accounts"}>
          Overview
        </a>
        {ordered.map((g) => (
          <a
            key={g.id}
            href={"#accounts/group/" + g.id}
            aria-current={gid === g.id}
          >
            {g.pinned && <Pin />}
            <ProviderLogo provider={g.name} />
            {g.name}{" "}
            <small>
              {accounts.filter((a) => a.group === g.id && !a.archived).length}
            </small>
          </a>
        ))}
        <a href="#accounts/settings" aria-current={settings}>
          <Settings />
          Settings
        </a>
      </nav>
      <div className={s.content} key={view}>
      {error && (
        <p role="alert">
          {error}{" "}
          <a href={location.hash} target="_blank" rel="noreferrer">
            Review latest ↗
          </a>
        </p>
      )}
      <fieldset disabled={busy} className={view==="accounts"?s.overview:undefined}>
        {view === "accounts" ? (
          accounts.length ? (
            <Graph
              accounts={accounts}
              links={links}
              name={name}
              focus={focus}
              select={select}
            />
          ) : (
            <p className={s.empty}>
              Add accounts in a provider tab to start your connection map.
            </p>
          )
        ) : settings ? (
          <Groups data={snapshot} save={save} />
        ) : !groups.length ? (
          <a href="#accounts/settings">Create a provider group</a>
        ) : (
          <>
            <div className={s.tools}>
              {group && <>
                <button onClick={() => paste(true)}>Bulk add</button>
                <button className={s.primary} onClick={() => open(blank(group.id))}>
                  <Plus /> Add account
                </button>
              </>}
              <label className={s.search}>
                <Search />
                <input
                  placeholder="Search provider, label or identifier"
                  value={query}
                  onChange={(e) => {
                    search(e.target.value);
                    select("");
                  }}
                />
              </label>
              <select
                aria-label="Status"
                value={Number(archived)}
                onChange={() => {
                  archive(!archived);
                  select("");
                }}
              >
                <option value="0">Active</option>
                <option value="1">Archived</option>
              </select>
              <button aria-pressed={!map} onClick={() => showMap(false)}>
                <List />
                List
              </button>
              <button aria-pressed={map} onClick={() => showMap(true)}>
                <Network />
                Map
              </button>
            </div>
            {map && selected ? (
              <Mesh
                data={snapshot}
                root={selected}
                name={name}
                select={select}
                open={open}
              />
            ) : (
              <>
                <div className={s.table}>
                  {visible.map((a) => {
                    const logins = links.filter(
                      (l) => l.from === a.id && l.kind === "login",
                    );
                    const recovery = links.filter(
                      (l) => l.from === a.id && l.kind === "recovery",
                    );
                    const targets = (ls: Link[]) =>
                      ls
                        .map((l) => name(accounts.find((b) => b.id === l.to)!))
                        .join(", ");
                    const warning = !archived && issue(a);
                    return (
                      <button
                        className={s.record}
                        key={a.id}
                        onClick={() => open(a)}
                      >
                        <span>
                          <strong>
                            <ProviderLogo provider={name(a).split(" · ")[0]} />
                            {name(a)}
                          </strong>
                          {a.label && <small>{a.handle}</small>}
                          {warning && (
                            <small className={s.warn}>{warning}</small>
                          )}
                        </span>
                        <span>
                          <small>Signs in with</small>
                          {[targets(logins), a.direct === "Yes" ? "Direct" : ""]
                            .filter(Boolean)
                            .join(", ") || "—"}
                        </span>
                        <span>
                          <small>Recovery</small>
                          {targets(recovery) || "—"}
                        </span>
                        <span>
                          <small>Depends on this</small>
                          {
                            [...paths(links, a.id).keys()].filter(
                              (id) => id !== a.id,
                            ).length
                          }
                        </span>
                      </button>
                    );
                  })}
                </div>
                {!visible.length && (
                  <p className={s.empty}>
                    {query || archived
                      ? "No matching accounts."
                      : "Add your first account or paste a list of identifiers."}
                  </p>
                )}
              </>
            )}
          </>
        )}
      </fieldset>
      </div>
      {(edit || bulk) && (
        <Editor
          data={snapshot}
          initial={edit ?? blank(group?.id ?? groups[0].id)}
          bulk={bulk}
          busy={busy}
          error={error}
          save={save}
          close={() => {
            open(undefined);
            paste(false);
            warn("");
          }}
        />
      )}
    </section>
  );
}

type Save = { data: Data; save: (d: Data, onSaved?: () => void) => void };
function Groups({ data, save }: Save) {
  const [name, set] = useState(""),
    [id, edit] = useState("");
  const { groups, accounts } = data;
  const update = (groups: Group[], done?: () => void) =>
    save({ ...data, groups }, done);
  const duplicate = groups.some(
    (g) => g.id !== id && g.name.toLowerCase() === name.trim().toLowerCase(),
  );
  return (
    <>
      <form
        className={s.row}
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || duplicate) return;
          update(
            id
              ? groups.map((g) => (g.id === id ? { ...g, name } : g))
              : [...groups, { id: crypto.randomUUID(), name, pinned: false }],
            () => {
              set("");
              edit("");
            },
          );
        }}
      >
        <input
          required
          maxLength={40}
          placeholder="Provider name"
          value={name}
          onChange={(e) => set(e.target.value)}
        />
        <button className={s.primary} disabled={duplicate}>
          {id ? "Rename" : "Add group"}
        </button>
        {id && (
          <button
            type="button"
            onClick={() => {
              edit("");
              set("");
            }}
          >
            Cancel
          </button>
        )}
        {duplicate && "Group already exists."}
      </form>
      {groups.map((g, i) => {
        const count = accounts.filter((a) => a.group === g.id).length;
        function move(j: number) {
          const next = [...groups];
          next.splice(j, 0, ...next.splice(i, 1));
          update(next);
        }
        return (
          <div key={g.id} className={s.group}>
            <strong>
              <ProviderLogo provider={g.name} />
              {g.name} · {count}
            </strong>
            <button
              title="Rename"
              onClick={() => {
                edit(g.id);
                set(g.name);
              }}
            >
              <Pencil />
            </button>
            <button
              title="Pin first"
              aria-pressed={g.pinned}
              onClick={() =>
                update(
                  groups.map((x) =>
                    x === g ? { ...g, pinned: !g.pinned } : x,
                  ),
                )
              }
            >
              <Pin />
            </button>
            <button title="Move up" disabled={!i} onClick={() => move(i - 1)}>
              <ArrowUp />
            </button>
            <button
              title="Move down"
              disabled={i === groups.length - 1}
              onClick={() => move(i + 1)}
            >
              <ArrowDown />
            </button>
            <button
              title={count ? "Move all accounts first" : "Delete group"}
              disabled={!!count || id === g.id}
              onClick={() =>
                confirm("Remove empty group " + g.name + "?") &&
                update(groups.filter((x) => x !== g))
              }
            >
              <Trash2 />
            </button>
          </div>
        );
      })}
      <p>
        Move all accounts, including archived ones, before deleting a group.
      </p>
    </>
  );
}

function Mesh({
  data,
  root,
  name,
  select,
  open,
}: {
  data: Data;
  root: Account;
  name: (a: Account) => string;
  select: (id: string) => void;
  open: (a: Account) => void;
}) {
  const [filter, set] = useState(""),
    [full, all] = useState(false);
  const account = (id: string) => data.accounts.find((a) => a.id === id)!;
  const filtered = useMemo(
    () => data.links.filter((e) => !filter || e.kind === filter),
    [data.links, filter],
  );
  const node = (a: Account) => (
    <button
      onClick={() => {
        select(a.id);
        all(false);
      }}
    >
      <ProviderLogo provider={name(a).split(" · ")[0]} />
      {name(a)}
      {a.archived ? " (archived)" : ""}
    </button>
  );
  function side(incoming: boolean) {
    const edges = filtered.filter(
      (e) => (incoming ? e.to : e.from) === root.id,
    );
    return (
      <div className={s.stack}>
        {edges.map((e) => (
          <div key={key(e)}>
            <small>
              {relations[e.kind][incoming ? 1 : 0]}{" "}
              {e.kind === "related" ? "↔" : "→"}
            </small>
            {node(account(other(e, root.id)))}
          </div>
        ))}
        {!edges.length && <small>No links</small>}
      </div>
    );
  }
  return (
    <>
      <div className={s.row}>
        <select
          aria-label="Center account"
          value={root.id}
          onChange={(e) => select(e.target.value)}
        >
          {data.accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {name(a)} · {a.handle}
            </option>
          ))}
        </select>
        <select
          aria-label="Relationship"
          value={filter}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">All connections</option>
          {kinds.map((k) => (
            <option value={k} key={k}>
              {relations[k][0]}
            </option>
          ))}
        </select>
        <button aria-pressed={full} onClick={() => all(!full)}>
          Full map
        </button>
        <button
          onClick={() => {
            set("");
            select("");
            all(false);
          }}
        >
          Reset
        </button>
      </div>
      {full ? (
        <div>
          <Graph
            accounts={data.accounts}
            links={filtered}
            name={name}
            focus={root.id}
            select={select}
          />
          <details>
            <summary>Connection list</summary>
            {filtered.map((l) => (
              <div key={key(l)} className={s.group}>
                {node(account(l.from))}
                <small>
                  {relations[l.kind][0]} {l.kind === "related" ? "↔" : "→"}
                </small>
                {node(account(l.to))}
              </div>
            ))}
            {data.accounts
              .filter((a) => !filtered.some((e) => touches(e, a.id)))
              .map((a) => (
                <div key={a.id}>{node(a)}</div>
              ))}
          </details>
        </div>
      ) : (
        <div className={s.mesh}>
          {side(true)}
          <button className={s.primary} onClick={() => open(root)}>
            <ProviderLogo provider={name(root).split(" · ")[0]} />
            {name(root)} <Pencil />
          </button>
          {side(false)}
        </div>
      )}
      <Impact data={data} id={root.id} />
    </>
  );
}
function Impact({ data, id }: { data: Data; id: string }) {
  const get = (id: string) => data.accounts.find((a) => a.id === id)!;
  return (
    <>
      {(["login", "recovery"] as const).map((kind) => {
        const list = paths(data.links, id, kind);
        return list.size ? (
          <div className={s.stack} key={kind}>
            <strong>
              {kind === "login"
                ? "Sign-in dependencies"
                : "Recovery dependencies"}
            </strong>
            {[...list].map(([start, path]) => (
              <div key={start}>
                {start === id && <b className={s.warn}>Circular path · </b>}
                {path.map((i) => get(i).label || get(i).handle).join(" → ")}
                {kind === "login" &&
                  (get(start).direct === "Yes" ||
                    data.links.some(
                      (l) =>
                        l.kind === "login" &&
                        l.from === start &&
                        l.to !== path[1],
                    )) && <small>Another sign-in method recorded</small>}
              </div>
            ))}
          </div>
        ) : null;
      })}
    </>
  );
}
function Editor({
  data,
  initial,
  bulk,
  busy,
  error,
  save,
  close,
}: Save & {
  initial: Account;
  bulk: boolean;
  busy: boolean;
  error: string;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const [a, set] = useState(initial),
    [links, connect] = useState(data.links),
    [extra, add] = useState<Account[]>([]);
  const [text, type] = useState(""),
    [kind, relation] = useState<Kind>("login"),
    [target, choose] = useState(""),
    [newGroup, provider] = useState(data.groups[0].id);
  const [filter, search] = useState("");
  const others = [...data.accounts.filter((x) => x.id !== a.id), ...extra];
  const current = links.filter((l) => touches(l, a.id));
  const linked = others.filter(
    (x) => data.accounts.includes(x) || current.some((l) => touches(l, x.id)),
  );
  const exists = data.accounts.some((x) => x.id === a.id);
  const options = data.groups.map((g) => (
    <option key={g.id} value={g.id}>
      {g.name}
    </option>
  ));
  const display = (x: Account) =>
    data.groups.find((g) => g.id === x.group)?.name +
    " · " +
    (x.label ? x.label + " · " : "") +
    x.handle +
    (x.archived ? " (archived)" : "");
  const { rows, duplicates } = batch(
    text,
    others.filter((x) => x.group === a.group).map((x) => x.handle),
  );
  const duplicate = (group: string, handle: string) =>
    others.some((x) => x.group === group && x.handle === handle.trim());
  const candidate = { from: a.id, to: target, kind };
  const creating = target === "new";
  const validTarget = creating
    ? filter.trim() &&
      !duplicate(newGroup, filter) &&
      !(a.group === newGroup && a.handle.trim() === filter.trim())
    : target && !links.some((l) => key(l) === key(candidate));
  function update(patch: Partial<Account>) {
    set({ ...a, checked: null, ...patch });
  }
  function link() {
    if (!validTarget) return;
    const next = creating ? blank(newGroup, filter.trim()) : undefined;
    if (next) add([...extra, next]);
    connect([...links, { ...candidate, to: next?.id ?? target }]);
    update({});
    choose("");
    search("");
  }
  const draft = { ...data, links, accounts: [...linked, a] };
  const invalid = bulk
    ? !rows.length || rows.some((r) => r.length > 160)
    : !a.handle.trim() || duplicate(a.group, a.handle);
  return (
    <dialog
      ref={dialog}
      className={s.drawer}
      aria-label="Account editor"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <fieldset disabled={busy} className={s.stack}>
        <div className={s.row}>
          <h2>{bulk ? "Bulk add" : exists ? "Edit account" : "Add account"}</h2>
          <button onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        <p>
          Record identifiers only. Never enter passwords, tokens or recovery
          codes.
        </p>
        <label>
          Provider
          <select
            value={a.group}
            onChange={(e) => update({ group: e.target.value })}
          >
            {options}
          </select>
        </label>
        {bulk ? (
          <>
            <label>
              One identifier per line
              <textarea
                rows={7}
                value={text}
                onChange={(e) => type(e.target.value)}
              />
            </label>
            <strong>
              {rows.length} new · {duplicates.length} duplicates skipped
            </strong>
            {duplicates.length > 0 && <p>Skipped · {duplicates.join(", ")}</p>}
            {rows.some((r) => r.length > 160) && (
              <p role="alert">Each identifier must fit in 160 characters.</p>
            )}
            <details>
              <summary>Preview import</summary>
              {rows.map((row) => (
                <div key={row}>{row}</div>
              ))}
            </details>
          </>
        ) : (
          <>
            <label>
              Email, username or ID
              <input
                maxLength={160}
                autoComplete="off"
                value={a.handle}
                onChange={(e) => update({ handle: e.target.value })}
              />
            </label>
            {duplicate(a.group, a.handle) && (
              <p role="alert">This identifier already exists in this group.</p>
            )}
            <label>
              Label (optional)
              <input
                maxLength={60}
                value={a.label}
                onChange={(e) => update({ label: e.target.value })}
              />
            </label>
            <label>
              Can sign in directly
              <select
                value={a.direct}
                onChange={(e) =>
                  update({ direct: e.target.value as Account["direct"] })
                }
              >
                {["Unknown", "Yes", "No"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <h3>Connections</h3>
            {current.map((l) => (
              <div key={key(l)} className={s.group}>
                <span>
                  {relations[l.kind][l.from === a.id ? 0 : 1]}
                  <br />
                  {display(others.find((x) => x.id === other(l, a.id))!)}
                </span>
                {l.from === a.id && (
                  <button
                    title="Edit connection"
                    onClick={() => {
                      relation(l.kind);
                      choose(l.to);
                      search("");
                      connect(links.filter((x) => x !== l));
                      update({});
                    }}
                  >
                    <Pencil />
                  </button>
                )}
                <button
                  onClick={() => {
                    connect(links.filter((x) => x !== l));
                    update({});
                  }}
                >
                  Unlink
                </button>
              </div>
            ))}
            <select
              aria-label="Relationship"
              value={kind}
              onChange={(e) => relation(e.target.value as Kind)}
            >
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {relations[k][0]}
                </option>
              ))}
            </select>
            <input
              maxLength={160}
              placeholder="Search or enter a new identifier"
              value={filter}
              onChange={(e) => {
                search(e.target.value);
                if (!creating) choose("");
              }}
            />
            <select
              aria-label="Connected account"
              value={target}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">Choose account</option>
              <option value="new">+ Create from search</option>
              {others
                .filter((x) =>
                  display(x).toLowerCase().includes(filter.toLowerCase()),
                )
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {display(x)}
                  </option>
                ))}
            </select>
            {creating && (
              <label>
                New account provider
                <select
                  value={newGroup}
                  onChange={(e) => provider(e.target.value)}
                >
                  {options}
                </select>
              </label>
            )}
            {target && (
              <p>
                {a.label || a.handle || "This account"}{" "}
                {relations[kind][0].toLowerCase()}{" "}
                {creating
                  ? filter
                  : display(others.find((x) => x.id === target)!)}
                .
              </p>
            )}
            <button disabled={!validTarget} onClick={link}>
              Add connection
            </button>
            {target && (
              <button onClick={() => choose("")}>Cancel connection</button>
            )}
            <Impact data={draft} id={a.id} />
            <button
              onClick={() => set({ ...a, checked: new Date().toISOString() })}
            >
              {a.checked
                ? "Checked " + a.checked.slice(0, 10)
                : "Mark details checked"}
            </button>
            {exists && (
              <div className={s.row}>
                <button onClick={() => update({ archived: !a.archived })}>
                  {a.archived ? "Restore on save" : "Archive on save"}
                </button>
                <button
                  disabled={
                    !!current.length || data.links.some((l) => touches(l, a.id))
                  }
                  onClick={() =>
                    confirm("Remove this entry permanently from PersonalHQ?") &&
                    save({
                      ...data,
                      accounts: data.accounts.filter((x) => x.id !== a.id),
                    })
                  }
                >
                  Delete
                </button>
                {data.links.some((l) => touches(l, a.id)) && (
                  <small>Unlink and save before deleting.</small>
                )}
              </div>
            )}
          </>
        )}
        {error && (
          <p role="alert">
            {error}{" "}
            <a href={location.hash} target="_blank" rel="noreferrer">
              Review latest ↗
            </a>
          </p>
        )}
        <div className={s.footer}>
          <button onClick={close}>Cancel</button>
          <button
            disabled={invalid || !!target}
            className={s.primary}
            onClick={() =>
              save(
                bulk
                  ? {
                      ...data,
                      accounts: [
                        ...data.accounts,
                        ...rows.map((r) => blank(a.group, r)),
                      ],
                    }
                  : draft,
              )
            }
          >
            {busy ? "Saving…" : bulk ? "Import accounts" : "Save changes"}
          </button>
        </div>
      </fieldset>
    </dialog>
  );
}
