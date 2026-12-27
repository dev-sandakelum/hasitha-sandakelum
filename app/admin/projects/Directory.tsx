import { useRefreshKey } from "../useAdminSync";
import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { adminJson } from "../errors/issues";
import ProviderLogo from "../accounts/ProviderLogo";
import {
  directoryLink,
  roles,
  type ProviderAccount,
  groupKey,
  type Project,
  type ProjectLink,
} from "./model";
import s from "./projects.module.css";

type Props = {
  items: Project[];
  links: ProjectLink[];
  busy: boolean;
  draft?: ProjectLink;
  edit: (link?: ProjectLink) => void;
  save: (links: ProjectLink[]) => void;
};

export default function Directory({
  items,
  links,
  busy,
  draft,
  edit,
  save,
}: Props) {
  const [accounts, setAccounts] = useState<ProviderAccount[]>();
  const [failed, setFailed] = useState(false);
  const revision = useRefreshKey("Accounts");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    adminJson(
      "/admin/projects",
      {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", "X-PersonalHQ": "1" },
        body: JSON.stringify({ accounts: true }),
      },
      {
        area: "Projects",
        operation: "Load account choices",
        write: false,
        valid: (v) => Array.isArray(v.accounts),
      },
    )
      .then((result) => {
        if (!controller.signal.aborted) {
          setAccounts(result.accounts);
          setFailed(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [attempt, revision]);
  const warning = failed && (
    <p role="alert">
      Account names unavailable.{" "}
      <button type="button" onClick={() => retry((n) => n + 1)}>
        Retry
      </button>
    </p>
  );
  const groups = new Map<string, ProjectLink[]>();
  for (const link of links) {
    const id = groupKey(link);
    const group = groups.get(id) ?? [];
    group.push(link);
    groups.set(id, group);
  }
  if (draft) {
    const existing = links.some((l) => l.id === draft.id);
    const selected = items.find((p) => p.id === draft.projectId);
    const parsed = directoryLink.safeParse({
      ...draft,
      projectId: selected?.id ?? null,
      name: selected?.name ?? draft.name,
    });
    const duplicate =
      parsed.success &&
      links.some(
        (l) =>
          l.id !== draft.id &&
          groupKey(l) === groupKey(parsed.data) &&
          new URL(l.url).href === new URL(parsed.data.url).href,
      );
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!parsed.success || duplicate) return;
          save(
            existing
              ? links.map((l) => (l.id === draft.id ? parsed.data : l))
              : [parsed.data, ...links],
          );
        }}
      >
        <fieldset disabled={busy}>
          <legend>{existing ? "Edit link" : "New link"}</legend>
          <label>
            Project
            <select
              value={selected?.id ?? ""}
              onChange={(e) => {
                const project = items.find((p) => p.id === e.target.value);
                edit({
                  ...draft,
                  projectId: project?.id ?? null,
                  name: project?.name ?? "",
                });
              }}
            >
              <option value="">Standalone project</option>
              {items.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.visible ? "" : " (hidden)"}
                </option>
              ))}
            </select>
          </label>
          {!selected && (
            <label>
              Project name
              <input
                required
                maxLength={100}
                list="standalone-projects"
                value={draft.name}
                onChange={(e) => edit({ ...draft, name: e.target.value })}
              />
              <datalist id="standalone-projects">
                {[...groups.values()]
                  .filter((g) => !g[0].projectId)
                  .map(([l]) => (
                    <option key={l.id} value={l.name} />
                  ))}
              </datalist>
            </label>
          )}
          <label>
            Label
            <input
              required
              maxLength={80}
              placeholder="Demo, repository or docs"
              value={draft.label}
              onChange={(e) => edit({ ...draft, label: e.target.value })}
            />
          </label>
          <label>
            Public URL
            <input
              required
              type="url"
              maxLength={2048}
              placeholder="https://"
              value={draft.url}
              onChange={(e) => edit({ ...draft, url: e.target.value })}
            />
          </label>
          {warning}
          {roles.map(({ field, title, provider }) => {
            const choices =
              accounts?.filter(
                (a) =>
                  a.provider === provider &&
                  (!a.archived || a.id === draft[field]),
              ) ?? [];
            return (
              <label key={field}>
                <ProviderLogo provider={provider} />
                {title} · {provider}
                <select
                  disabled={!accounts}
                  value={draft[field] ?? ""}
                  onChange={(e) =>
                    edit({ ...draft, [field]: e.target.value || undefined })
                  }
                >
                  <option value="">
                    {!accounts ? "Accounts unavailable" : "Not linked"}
                  </option>
                  {draft[field] &&
                    !choices.some((a) => a.id === draft[field]) && (
                      <option disabled value={draft[field]}>
                        Account unavailable
                      </option>
                    )}
                  {choices.map((a) => (
                    <option key={a.id} disabled={a.archived} value={a.id}>
                      {a.name}
                      {a.archived ? " (archived)" : ""}
                    </option>
                  ))}
                </select>
                {accounts && !choices.some((a) => !a.archived) && (
                  <small>
                    Add an active {provider} account in Accounts to link it
                    here.
                  </small>
                )}
              </label>
            );
          })}
          {duplicate && <p role="alert">This project already has that URL.</p>}
          {draft.url &&
            !directoryLink.shape.url.safeParse(draft.url).success && (
              <p role="alert">
                Enter an HTTP or HTTPS address without credentials.
              </p>
            )}
          <div>
            <button type="button" onClick={() => edit()}>
              Cancel
            </button>
            <button
              className={s.primary}
              disabled={!parsed.success || duplicate}
            >
              Save link
            </button>
          </div>
        </fieldset>
      </form>
    );
  }
  return (
    <>
      <p>
        {links.length
          ? links.length + " links · Admin only"
          : "No links yet. Add a link for a finished or in-progress project."}
      </p>
      {[...groups.entries()].map(([id, group]) => (
        <section key={id} className={s.directory}>
          <h2>
            {group[0].name} {!group[0].projectId && <small>Standalone</small>}
          </h2>
          {group.map((l) => (
            <article key={l.id}>
              <div>
                <strong>{l.label}</strong>
                <p>{l.url}</p>
                {roles.map(({ field, title, provider }) => {
                  if (!l[field]) return null;
                  const account = accounts?.find(
                    (a) => a.id === l[field] && a.provider === provider,
                  );
                  return (
                    <p key={field}>
                      <ProviderLogo provider={provider} />
                      {title} ·{" "}
                      {account?.name ??
                        (!accounts && !failed
                          ? "Loading…"
                          : "Account unavailable")}
                      {account?.archived ? " (archived)" : ""}
                    </p>
                  );
                })}
              </div>
              <a href={l.url} target="_blank" rel="noopener noreferrer">
                Open <ExternalLink />
              </a>
              <button
                disabled={busy}
                aria-label={"Edit " + l.label}
                onClick={() => edit(l)}
              >
                <Pencil />
              </button>
              <button
                disabled={busy}
                aria-label={"Delete " + l.label}
                onClick={() => {
                  if (
                    confirm("Delete this link from " + l.name + "?\n" + l.url)
                  )
                    save(links.filter((x) => x.id !== l.id));
                }}
              >
                <Trash2 />
              </button>
            </article>
          ))}
        </section>
      ))}
      {warning}
    </>
  );
}
