import { ArrowLeft, ArrowRight } from "lucide-react";
import { uploadedImage } from "./images";
import type { Post } from "./store";
import { dateLabel } from "./Article";
import d from "./index.module.css";

function Story({
  post,
  variant,
}: {
  post: Post;
  variant: "feature" | "compact" | "card";
}) {
  const cover =
    uploadedImage(post.cover, post.id) || /^https:\/\//i.test(post.cover);
  const minutes = Math.max(
    1,
    Math.ceil(post.body.trim().split(/\s+/).length / 220),
  );
  return (
    <a className={d[variant]} href={"/blogs?id=" + post.id}>
      <div className={d.art}>
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element -- Covers may use external HTTPS hosts.
          <img
            src={post.cover}
            loading={variant === "feature" ? "eager" : "lazy"}
            alt=""
            referrerPolicy="no-referrer"
          />
        )}
      </div>
      <div className={d.caption}>
        <h2>{post.title}</h2>
        {variant !== "compact" && post.summary && <p>{post.summary}</p>}
        <small>
          <time dateTime={post.published_at!}>
            {dateLabel(post.published_at!)}
          </time>{" "}
          · {minutes} min read
        </small>
      </div>
    </a>
  );
}
export default function BlogIndex({
  posts,
  page,
  hasNext,
}: {
  posts: Post[];
  page: number;
  hasNext: boolean;
}) {
  const [first, ...rest] = posts;
  const latest = rest.slice(0, 4);
  const more = rest.slice(4);
  return (
    <div className={d.index} data-blog-index="">
      <h1 className="sr-only">Blog</h1>
      {first ? (
        <div className={d.top}>
          <Story post={first} variant="feature" />
          {latest.length > 0 && (
            <section className={d.latest}>
              <h2>{page === 1 ? "Latest posts" : "More posts"}</h2>
              {latest.map((post) => (
                <Story key={post.id} post={post} variant="compact" />
              ))}
            </section>
          )}
        </div>
      ) : (
        <p>
          {page === 1
            ? "No posts yet. Check back soon for new articles."
            : "No more posts."}
        </p>
      )}
      {more.length > 0 && (
        <section className={d.more}>
          <h2>More to read</h2>
          <div className={d.grid}>
            {more.map((post) => (
              <Story key={post.id} post={post} variant="card" />
            ))}
          </div>
        </section>
      )}
      {(page > 1 || hasNext) && (
        <nav aria-label="Blog pages" className={d.pages}>
          {page > 1 ? (
            <a href={page === 2 ? "/blogs" : "/blogs?page=" + (page - 1)}>
              <ArrowLeft size={18} />
              Newer
            </a>
          ) : (
            <span />
          )}
          <span aria-current="page">{page}</span>
          {hasNext ? (
            <a href={"/blogs?page=" + (page + 1)}>
              Older
              <ArrowRight size={18} />
            </a>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
