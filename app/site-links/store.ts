import "server-only";
import { InputError } from "../admin/sources/api";
import { request } from "../feedback/store";
import { keys, defaults, normalize, catalog, heroKeys, type LinkSettings } from "./model";

export async function siteLinks() {
  return (await linkSnapshot()).links;
}

export async function linkSnapshot(input?: unknown, version?: string) {
  const destinations: LinkSettings = { ...defaults };
  if (input !== undefined) {
    if (
      !input ||
      typeof input !== "object" ||
      Object.keys(input).some(k => k !== "hiddenInHero" && !Object.hasOwn(catalog, k))
    )
      throw Error("Invalid settings");
    const settings = input as LinkSettings;
    const hidden = settings.hiddenInHero ?? [];
    if (!Array.isArray(hidden) || hidden.some(k => !heroKeys.includes(k)))
      throw Error("Invalid hero visibility");
    destinations.hiddenInHero = [...new Set(hidden)];
    for (const key of keys) {
      const value = normalize(key, settings[key]);
      if (value === null) throw Error("Invalid " + catalog[key][0]);
      destinations[key] = value;
    }
  }
  const [row] = await request<{ destinations: Partial<LinkSettings>; revision: string }[]>(
    "site_links?id=eq.true&select=destinations,revision" + (input === undefined ? "" : "&revision=eq." + encodeURIComponent(version ?? "")),
    input === undefined ? "GET" : "PATCH",
    input === undefined ? undefined : { destinations },
  );
  if (!row && input !== undefined) throw new InputError("Links changed elsewhere. Reload before saving.");
  if (!row) throw Error("Missing link settings");
  for (const k of keys)
    destinations[k] = normalize(k, row.destinations[k] ?? defaults[k]) ?? "";
  const hidden = row.destinations.hiddenInHero;
  destinations.hiddenInHero = heroKeys.filter(k => Array.isArray(hidden) && hidden.includes(k));
  return {links:destinations, version:row.revision};
}
