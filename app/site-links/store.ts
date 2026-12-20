import "server-only";
import { request } from "../feedback/store";
import { keys, defaults, normalize, catalog, type Destinations } from "./model";

export async function siteLinks(input?: unknown) {
  const destinations = { ...defaults };
  if (input !== undefined) {
    if (
      !input ||
      typeof input !== "object" ||
      Object.keys(input).length !== keys.length
    )
      throw Error("Invalid settings");
    for (const key of keys) {
      const value = normalize(key, (input as Destinations)[key]);
      if (value === null) throw Error("Invalid " + catalog[key][0]);
      destinations[key] = value;
    }
  }
  const [row] = await request<{ destinations: Partial<Destinations> }[]>(
    "site_links?id=eq.true&select=destinations",
    input === undefined ? "GET" : "PATCH",
    input === undefined ? undefined : { destinations },
  );
  if (!row) throw Error("Missing link settings");
  return Object.fromEntries(
    keys.map((k) => [
      k,
      normalize(k, row.destinations[k] ?? defaults[k]) ?? "",
    ]),
  ) as Destinations;
}
