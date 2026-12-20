/* eslint-disable @next/next/no-img-element -- Load owner-supplied HTTPS images directly without proxying arbitrary hosts. */
import Markdown from "react-markdown";
import Image from "next/image";
import CopyLink from "./CopyLink";
import SocialLinks from "./SocialLinks";
import { socialKeys } from "./social";
import { fromMarkdown } from "mdast-util-from-markdown";
import type { Nodes } from "mdast";
import Outline from "./Outline";
import { uploadedImage } from "./images";
import type { Post } from "./store";
import s from "./blog.module.css";

export function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

function text(node: Nodes): string {
  if ("children" in node) return node.children.map(text).join("");
  if (node.type === "image") return node.alt ?? "";
  return "value" in node ? node.value : "";
}

export default function Article({ post, publicPage = false }: { post: Post; publicPage?: boolean }) {
  const frontMatter = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.exec(post.body);
  const headings = fromMarkdown(post.body).children.flatMap((node) => {
    if (node.type !== "heading" || !node.position || node.depth < 2 || node.depth > 3)
      return [];
    if ((node.position.start.offset ?? 0) < (frontMatter?.[0].length ?? 0)) return [];
    const title = text(node).trim();
    return title ? [{ title, id: "section-" + node.position.start.line, depth: node.depth }] : [];
  });
  return (
    <article className={s.article}>
      <h1>{post.title || "Untitled draft"}</h1>
      <div className={s.byline}>
        <Image src="/flow-portrait.png" alt="" width={42} height={42} />
        <div>
          <strong>{post.author}</strong>
          {post.published_at ? <time dateTime={post.published_at}>{dateLabel(post.published_at)}</time> : "Draft"}
          {" · "}{Math.max(1, Math.ceil(post.body.trim().split(/\s+/).length / 220))} min read
        </div>
        {publicPage && <CopyLink id={post.id} />}
      </div>
      {(/^https:\/\//i.test(post.cover) ||
        uploadedImage(post.cover, post.id)) && (
        <img
          className={s.cover}
          src={post.cover}
          referrerPolicy="no-referrer"
          alt=""
        />
      )}
      {headings.length > 0 && <Outline headings={headings} />}
      <div className={s.prose}>
        <Markdown
          skipHtml
          urlTransform={(url) =>
            /^(https?:\/\/|mailto:|#|\/(?!\/))/i.test(url) ? url : ""
          }
          components={{
            p: ({ children, node }) => {
              const first = node?.children[0];
              const names = node?.children.length === 1 && first?.type === "text"
                ? socialKeys(first.value) : null;
              return names ? <SocialLinks names={names} /> : <p>{children}</p>;
            },
            h2: ({ children, node }) => (
              <h2 id={"section-" + node?.position?.start.line}>{children}</h2>
            ),
            h3: ({ children, node }) => (
              <h3 id={"section-" + node?.position?.start.line}>{children}</h3>
            ),
            img: ({ src, alt }) =>
              typeof src === "string" &&
              (src.startsWith("https://") || uploadedImage(src, post.id)) ? (
                <img src={src} alt={alt ?? ""} referrerPolicy="no-referrer" />
              ) : null,
          }}
        >
          {post.body}
        </Markdown>
      </div>
    </article>
  );
}
