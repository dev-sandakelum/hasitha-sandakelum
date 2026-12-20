export const sections = [
  "Home",
  "About",
  "Skills",
  "Projects",
  "Journey",
  "Contact",
] as const;
export const catalog = {
  linkedin: ["LinkedIn", ""],
  github: ["GitHub", ""],
  youtube: ["YouTube", ""],
  whatsapp: ["WhatsApp Channel", ""],
  x: ["X", ""],
  instagram: ["Instagram", ""],
  threads: ["Threads", ""],
  email: ["Email", ""],
  vscode: ["Developer tools", "/#skills"],
  microsoft: ["Microsoft", "/#journey"],
  viewProjects: ["View Projects", "/#projects"],
  cv: ["Download CV", "/cv"],
  blogs: ["Blogs", "/blogs"],
  portfolio: ["Back to portfolio", "/"],
  example: ["Example feedback form", "/feedback?id=example"],
  home: ["Home", "/#home"],
  about: ["About", "/#about"],
  skills: ["Skills", "/#skills"],
  projects: ["Projects", "/#projects"],
  journey: ["Journey", "/#journey"],
  contact: ["Contact", "/#contact"],
} as const;
export type Key = keyof typeof catalog;
export type Destinations = Record<Key, string>;
export type LinkSettings = Destinations & { hiddenInHero?: Key[] };
export const heroKeys: readonly Key[] = [
  "viewProjects", "linkedin", "github", "vscode", "microsoft", "youtube",
  "whatsapp", "x", "instagram", "threads", "email",
];
export const keys = Object.keys(catalog) as Key[];
export const defaults = Object.fromEntries(
  keys.map((k) => [k, catalog[k][1]]),
) as Destinations;
const social = {
  linkedin: ["linkedin.com"],
  github: ["github.com"],
  youtube: ["youtube.com", "youtu.be"],
  whatsapp: ["whatsapp.com"],
  x: ["x.com", "twitter.com"],
  instagram: ["instagram.com"],
  threads: ["threads.com", "threads.net"],
};
export function normalize(k: Key, value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (!v) return "";
  if (v.length > 2048 || /[\s\\\u0000-\u001f]/.test(v)) return null;
  if (k === "email") {
    const email = v.replace(/^mailto:/i, "");
    return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)
      ? "mailto:" + email
      : null;
  }
  if (!(k in social) && Object.values(defaults).includes(v)) return v;
  if (!/^https:\/\//i.test(v)) return null;
  try {
    const u = new URL(v);
    if (u.username || u.password || !u.hostname.includes(".")) return null;
    if (k === "whatsapp" && (!["whatsapp.com", "www.whatsapp.com"].includes(u.hostname) ||
      u.port || !/^\/channel\/[A-Za-z0-9_-]+\/?$/.test(u.pathname))) return null;
    if (k in social) {
      const hosts = social[k as keyof typeof social];
      if (
        !hosts.some((h) => u.hostname === h || u.hostname.endsWith("." + h)) ||
        u.pathname === "/" ||
        u.pathname === "/results"
      )
        return null;
    }
    return u.href;
  } catch {
    return null;
  }
}
