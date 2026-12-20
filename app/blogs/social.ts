import { defaults, keys, normalize, type Destinations, type Key } from "../site-links/model";

export function socialKeys(raw: string): Key[] | null {
  const match = /^\{\{links:([^{}\n]*)\}\}$/.exec(raw.trim());
  if (!match) return null;
  const names = match[1].split(",").map(name => name.trim());
  return [...new Set(names.filter((name): name is Key => keys.includes(name as Key)))];
}

export function available(key: Key, links: Destinations) {
  return links[key] !== defaults[key] && !!normalize(key, links[key]);
}
