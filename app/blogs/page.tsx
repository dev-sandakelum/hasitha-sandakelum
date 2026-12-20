import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Article, { dateLabel } from "./Article";
import { published, validId } from "./store";
import s from "./blog.module.css";

export const metadata = {
  title: "Blogs | Hasitha Sandakelum",
  description: "Writing by Hasitha Sandakelum",
};
type Props = {
  searchParams: Promise<{ id?: string | string[]; page?: string | string[] }>;
};
async function Posts({ searchParams }: Props) {
  const { id, page } = await searchParams;
  if (id !== undefined && !validId(id)) notFound();
  const n =
    typeof page === "string" && /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1;
  const posts = await published(id, n).catch(() => null);
  if (!posts)
    return <p>Posts are temporarily unavailable. Please try again later.</p>;
  if (id) {
    if (!posts.length) notFound();
    return (
      <>
        <a className={s.back} href="/blogs">
          <ArrowLeft size={15} />
          All posts
        </a>
        <Article post={posts[0]} />
      </>
    );
  }
  return (
    <>
      <h1>Blog</h1>
      {!posts.length && (
        <p>
          {n === 1
            ? "No posts yet. Check back soon for new articles."
            : "No more posts."}
        </p>
      )}
      {posts.slice(0, 10).map((post) => (
        <a className={s.entry} key={post.id} href={"/blogs?id=" + post.id}>
          <time>{dateLabel(post.published_at!)}</time>
          <h2>
            {post.title} <ArrowUpRight size={20} />
          </h2>
          {post.summary && <p>{post.summary}</p>}
        </a>
      ))}
      <nav>
        {n > 1 && <a href={"/blogs?page=" + (n - 1)}>Newer posts</a>}
        {posts.length > 10 && (
          <a href={"/blogs?page=" + (n + 1)}>Older posts →</a>
        )}
      </nav>
    </>
  );
}
export default function Blogs(props: Props) {
  return (
    <div className={s.page}>
      <main>
        <header>
          <Link href="/">Hasitha Sandakelum</Link>
          <Link href="/#contact">
            Contact <ArrowUpRight size={15} />
          </Link>
        </header>
        <Suspense fallback={<p>Loading posts…</p>}>
          <Posts {...props} />
        </Suspense>
      </main>
    </div>
  );
}
