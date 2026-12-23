import type { Notice } from "./model";

export function parseNotice(n: Notice) {
  const fields: Record<string,string> = {};
  const sections = {summary: [] as string[], points: [] as string[], dates: [] as string[]};
  let current = sections.summary;
  let title = n.title.replace(/^TECMIS:\s*/i, "");
  let original = "", note = "", action = "";
  for (const raw of n.body.split(/\r?\n/)) {
    const line = raw.trim();
    if (/^##\s+/.test(line)) {
      title = line.slice(2).trim();
      continue;
    }
    if (/^###\s+/.test(line)) {
      const heading = line.slice(3).trim().replace(/:$/, "").toLowerCase();
      if (heading === "key points" || heading === "important dates") {
        current = heading === "key points" ? sections.points : sections.dates;
        continue;
      }
      current = sections.summary;
    }
    if (/^\*\*(posted|category|section|for):\*\*/i.test(line)) {
      for (const part of line.split(/\s*[·|]\s*(?=\*\*)/)) {
        const pair = part.match(/^\*\*(posted|category|section|for):\*\*\s*(.*)$/i);
        if (pair) fields[pair[1].toLowerCase()] = pair[2];
        else current.push(part);
      }
      continue;
    }
    const required = line.match(/^(?:>\s*)?\*\*Action required:\*\*\s*(.+)$/i);
    if (required) { action = required[1]; continue; }
    const link = line.match(/^\[[^\]]*original\]\((https?:\/\/[^\s]+)\)$/i);
    if (link && URL.canParse(link[1])) { original = link[1]; continue; }
    const sub = line.match(/^<sub>(.*)<\/sub>$/i);
    if (sub) { note = sub[1]; continue; }
    current.push(raw);
  }
  const summary = sections.summary.join("\n").trim();
  const points = sections.points.join("\n").trim();
  const dates = sections.dates.join("\n").trim();
  const preview = (summary || action || points || dates)
    .replace(/\[([^\]]+)\]\([^)]+\)/g,"$1").replace(/[*#`>]/g,"").trim();
  return {title, category:fields.category || "General", posted:fields.posted,
    audience:fields.for, section:fields.section, action, original, note, summary, points, dates, preview};
}
