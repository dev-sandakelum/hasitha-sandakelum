import { z } from "zod";

export const catalog = z
  .array(
    z.object({
      id: z.uuid(),
      name: z.string().trim().min(1).max(100),
      stack: z.string().trim().max(180),
      description: z.string().trim().min(1).max(500),
      details: z.string().trim().max(4000),
      url: z.union([z.literal(""), z.url({ protocol: /^https?$/ })]),
      cover: z.union([
        z.literal(""),
        z.uuid(),
        z.enum(["chasse-window.png", "nexera.jpg"]),
      ]),
      visible: z.boolean(),
    }),
  )
  .max(100)
  .refine((rows) => new Set(rows.map((p) => p.id)).size === rows.length);
export type Project = z.infer<typeof catalog>[number];
export const directoryLink = z.object({
  id: z.uuid(),
  projectId: z.uuid().nullable(),
  githubId: z.uuid().optional(),
  vercelId: z.uuid().optional(),
  name: z.string().trim().min(1).max(100),
  label: z.string().trim().min(1).max(80),
  url: z
    .string()
    .trim()
    .max(2048)
    .regex(/^https?:\/\//i)
    .pipe(z.url({ protocol: /^https?$/ }))
    .refine((value) => {
      try {
        const url = new URL(value);
        return !url.username && !url.password;
      } catch {
        return false;
      }
    }),
});
export type ProjectLink = z.infer<typeof directoryLink>;
export const roles = [
  { field: "githubId", provider: "GitHub", title: "Code" },
  { field: "vercelId", provider: "Vercel", title: "Hosting" },
] as const;
export type ProviderAccount = {
  id: string;
  provider: string;
  name: string;
  archived: boolean;
};
export function validAssignments(
  links: ProjectLink[],
  previous: ProjectLink[],
  accounts: ProviderAccount[],
) {
  const saved = new Map(previous.map((l) => [l.id, l]));
  return links.every((link) =>
    roles.every(
      ({ field, provider }) =>
        !link[field] ||
        saved.get(link.id)?.[field] === link[field] ||
        accounts.some(
          (a) => a.provider === provider && a.id === link[field] && !a.archived,
        ),
    ),
  );
}
export const groupKey = (link: ProjectLink) =>
  link.projectId ?? "name:" + link.name.trim().toLowerCase();
export function reconcile(items: Project[], links: ProjectLink[]) {
  return links.map((link) => {
    const project = items.find((p) => p.id === link.projectId);
    return project
      ? { ...link, name: project.name.trim() }
      : { ...link, projectId: null };
  });
}
export const projectDocument = z
  .object({ items: catalog, links: z.array(directoryLink).max(2000) })
  .transform(({ items, links }) => ({ items, links: reconcile(items, links) }))
  .refine(
    ({ links }) =>
      new Set(links.map((l) => l.id)).size === links.length &&
      new Set(
        links.map((l) => JSON.stringify([groupKey(l), new URL(l.url).href])),
      ).size === links.length,
  );
export function parseProjects(raw: unknown) {
  return projectDocument.parse(
    Array.isArray(raw) ? { items: raw, links: [] } : raw,
  );
}
export const coverSrc = (cover: string) =>
  cover.includes(".")
    ? "/portfolio/assets/" + cover
    : "/admin/projects/image?id=" + cover;
export const studio = "00000000-0000-4000-8000-000000000001";
export const nexera = "00000000-0000-4000-8000-000000000002";
