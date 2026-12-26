import { z } from "zod";

export const relations = {
  login: ["Signs in with", "Used to sign in to"],
  recovery: ["Recovers through", "Recovery account for"],
  email: ["Uses email from", "Email used by"],
  related: ["Related to", "Related to"],
} as const;
export type Kind = keyof typeof relations;
const id = z.string().uuid();
const group = z
  .object({ id, name: z.string().trim().min(1).max(40), pinned: z.boolean() })
  .strict();
const account = z
  .object({
    id,
    group: id,
    handle: z.string().trim().min(1).max(160),
    label: z.string().trim().max(60),
    direct: z.enum(["Unknown", "Yes", "No"]),
    archived: z.boolean(),
    checked: z.string().datetime().nullable(),
  })
  .strict();
const link = z
  .object({
    from: id,
    to: id,
    kind: z.enum(["login", "recovery", "email", "related"]),
  })
  .strict();
export type Account = z.infer<typeof account>;
export type Link = z.infer<typeof link>;
export type Group = z.infer<typeof group>;
export const key = (e: Link) =>
  [
    e.kind,
    ...(e.kind === "related" ? [e.from, e.to].sort() : [e.from, e.to]),
  ].join("/");
const unique = (values: string[]) => new Set(values).size === values.length;
export const inventory = z
  .object({
    groups: z.array(group).max(200),
    accounts: z.array(account).max(2000),
    links: z.array(link).max(5000),
  })
  .strict()
  .refine((d) => {
    const ids = new Set(d.accounts.map((a) => a.id));
    return (
      unique(d.groups.map((g) => g.id)) &&
      unique(d.groups.map((g) => g.name.toLowerCase())) &&
      ids.size === d.accounts.length &&
      unique(d.accounts.map((a) => a.group + "/" + a.handle)) &&
      d.accounts.every((a) => d.groups.some((g) => g.id === a.group)) &&
      unique(d.links.map(key)) &&
      d.links.every((l) => l.from !== l.to && ids.has(l.from) && ids.has(l.to))
    );
  });
export type Data = z.infer<typeof inventory>;
export type Snapshot = Data & { version: string };
export function initial(): Data {
  return {
    groups: ["Google", "GitHub", "Vercel", "Microsoft", "Instagram"].map(
      (name, i) => ({
        name,
        id: "00000000-0000-4000-8000-" + String(i + 1).padStart(12, "0"),
        pinned: false,
      }),
    ),
    accounts: [],
    links: [],
  };
}
export function paths(links: Link[], root: string, kind: Kind = "login") {
  const incoming = new Map<string, string[]>();
  for (const e of links)
    if (e.kind === kind) {
      const list = incoming.get(e.to) ?? [];
      list.push(e.from);
      incoming.set(e.to, list);
    }
  const queue = [[root]],
    found = new Map<string, string[]>();
  for (const path of queue) {
    for (const source of incoming.get(path[0]) ?? []) {
      if (found.has(source)) continue;
      const next = [source, ...path];
      found.set(source, next);
      if (source !== root) queue.push(next);
    }
  }
  return found;
}
export function batch(text: string, existing: string[]) {
  const used = new Set(existing),
    rows: string[] = [],
    duplicates: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const name = line.trim();
    if (!name) continue;
    if (used.has(name)) duplicates.push(name);
    else {
      rows.push(name);
      used.add(name);
    }
  }
  return { rows, duplicates };
}
