import { fromMarkdown } from "mdast-util-from-markdown";
import { socialKeys } from "../blogs/social";

export const templates = {
  Paragraph: "",
  Heading: "## ",
  Image: "![]()",
  Link: "[]()",
  "Social links": "{{links:}}",
  List: "- ",
  Quote: "> ",
  Code: "```\n\n```",
  Divider: "---",
  Markdown: "",
};
export type Kind = keyof typeof templates;
export type Block = { id: string; kind: Kind; raw: string; gap: string };
export const linkPattern = /^!?\[((?:\\.|[^\]\\])*)\]\(([^\s]*)\)$/;
export function parseBody(body: string): Block[] {
  const nodes = fromMarkdown(body).children;
  return nodes.map((node, i) => {
    const start = node.position!.start.offset!;
    const end = node.position!.end.offset!;
    const raw = body.slice(start, end);
    let kind: Kind = "Markdown";
    if (node.type === "heading" && /^#{1,6} /.test(raw)) kind = "Heading";
    if (node.type === "paragraph") {
      const child = node.children[0];
      if (
        node.children.length === 1 &&
        linkPattern.test(raw) &&
        (child.type === "link" || child.type === "image")
      )
        kind = child.type === "image" ? "Image" : "Link";
      else kind = "Paragraph";
      if (socialKeys(raw)) kind = "Social links";
    }
    if (node.type === "thematicBreak") kind = "Divider";
    if (node.type === "code" && /^```[^\n`]*\n[\s\S]*\n```$/.test(raw))
      kind = "Code";
    if (
      node.type === "blockquote" &&
      raw.split("\n").every((x) => x.startsWith("> "))
    )
      kind = "Quote";
    if (
      node.type === "list" &&
      raw.split("\n").every((x) => x.startsWith("- "))
    )
      kind = "List";
    return {
      id: String(i),
      kind,
      raw,
      gap: body.slice(i ? nodes[i - 1].position!.end.offset! : 0, start),
    };
  });
}
export function serialize(blocks: Block[], tail: string) {
  return blocks.map((b) => b.gap + b.raw).join("") + tail;
}
export function media(kind: "Image" | "Link", label: string, url: string) {
  return (
    (kind === "Image" ? "!" : "") +
    "[" +
    label.replace(/[\\[\]]/g, "\\$&") +
    "](" +
    url.replace(/ /g, "%20") +
    ")"
  );
}
