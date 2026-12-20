/* eslint-disable @next/next/no-img-element -- Load owner-supplied HTTPS images directly without proxying arbitrary hosts. */
import Markdown from "react-markdown";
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

export default function Article({ post }: { post: Post }) {
  const headings = post.body
    .replace(/^```[\s\S]*?^```/gm, (block) => block.replace(/[^\n]/g, ""))
    .split("\n")
    .flatMap((line, i) =>
      line.startsWith("## ") ? [{ title: line.slice(3), line: i + 1 }] : [],
    );
  return (
    <article className={s.article}>
      <h1>{post.title || "Untitled draft"}</h1>
      <div className={s.byline}>
        {post.author} ·{" "}
        {post.published_at ? dateLabel(post.published_at) : "Draft"} ·{" "}
        {Math.max(1, Math.ceil(post.body.trim().split(/\s+/).length / 220))} min
        read
      </div>
      {/^https:\/\//i.test(post.cover) && (
        <img
          className={s.cover}
          src={post.cover}
          referrerPolicy="no-referrer"
          alt=""
        />
      )}
      {headings.length > 2 && (
        <details>
          <summary>On this page</summary>
          {headings.map(({ title, line }) => (
            <a key={line} href={"#section-" + line}>
              {title}
            </a>
          ))}
        </details>
      )}
      <div className={s.prose}>
        <Markdown
          skipHtml
          urlTransform={(url) =>
            /^(https?:\/\/|mailto:|#|\/(?!\/))/i.test(url) ? url : ""
          }
          components={{
            h2: ({ children, node }) => (
              <h2 id={"section-" + node?.position?.start.line}>{children}</h2>
            ),
            img: ({ src, alt }) =>
              typeof src === "string" && src.startsWith("https://") ? (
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
