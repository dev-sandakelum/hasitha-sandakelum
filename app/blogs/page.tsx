import { cache, Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { siteLinks } from "../site-links/store";
import { defaults } from "../site-links/model";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Article from "./Article";
import BlogIndex from "./BlogIndex";
import { pageSize, published, validId } from "./store";
import { blogMetadata, BlogSchema } from "./seo";
import s from "./blog.module.css";
import d from "./index.module.css";

type Props = {
  searchParams: Promise<{ id?: string | string[]; page?: string | string[] }>;
};
async function blogQuery(searchParams: Props["searchParams"]) {
  await io();
  const { id, page } = await searchParams;
  if (id !== undefined && !validId(id)) notFound();
  if (!id && page !== undefined && (typeof page !== "string" || !/^[1-9]\d{0,5}$/.test(page))) notFound();
  return { id: id?.toLowerCase(), n: id || !page ? 1 : Number(page) };
}

const loadPosts = cache(async (id: string | undefined, n: number) => {
  const posts = await published(id, n).catch(() => null);
  if ((id || n > 1) && posts?.length === 0) notFound();
  return posts;
});

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { id, n } = await blogQuery(searchParams);
  const posts = await loadPosts(id, n);
  if (!posts) return { title: "Blog unavailable", robots: { index: false } };
  return blogMetadata(posts, n, !!id);
}

async function BlogContent({ searchParams }: Props) {
  const { id, n } = await blogQuery(searchParams);
  return (
    <Suspense fallback={<BlogSkeleton article={!!id} />}>
      <PublishedContent id={id} n={n} />
    </Suspense>
  );
}

async function PublishedContent({ id, n }: { id?: string; n: number }) {
  const [posts, links] = await Promise.all([
    loadPosts(id, n),
    siteLinks().catch(() => defaults),
  ]);
  const contact = links.contact === "/#contact" && !links.linkedin && !links.email
    ? "" : links.contact;
  return (
    <>
      <header>
        {links.portfolio && <a href={links.portfolio} className={s.brand}>Hasitha Sandakelum</a>}
        {links.blogs && <a href={links.blogs} className={s.blogLink}>Blog</a>}
        {contact && <a href={contact} className={s.contactLink}>
          Contact <ArrowUpRight size={15} />
        </a>}
      </header>
      <main>
        {posts && <BlogSchema posts={posts} page={n} article={!!id} />}
        {!posts ? <p>Posts are temporarily unavailable. Please try again later.</p>
          : id ? <>
            {links.blogs && <a className={s.back} href={links.blogs}>
              <ArrowLeft size={15} /> All posts
            </a>}
            <Article post={posts[0]} publicPage />
          </> : <BlogIndex posts={posts.slice(0,pageSize)} page={n} hasNext={posts.length>pageSize} />}
      </main>
    </>
  );
}

export default function Blogs({ searchParams }: Props) {
  return (
    <div className={s.page}>
      <Suspense fallback={<BlogSkeleton pending />}>
        <BlogContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function BlogSkeleton({ article = false, pending = false }: { article?: boolean; pending?: boolean }) {
  return (
    <div className={s.skeleton} role="status" aria-label={article ? "Loading article" : "Loading blog posts"}>
      <header aria-hidden="true"><span /><span /></header>
      <main aria-hidden="true">
        {pending ? null : article ? (
          <>
            <span className={s.backPlaceholder} />
            <span className={s.titlePlaceholder} />
            <span className={s.authorPlaceholder} />
            <span className={s.coverPlaceholder} />
          </>
        ) : (
          <div className={d.index} data-blog-index="">
            <div className={d.top}>
              <div className={d.feature}>
                <span className={d.art} />
                <div className={d.caption}>
                  <span className={s.titlePlaceholder} />
                  <span className={s.metaPlaceholder} />
                </div>
              </div>
              <section className={d.latest}>
                <span className={s.titlePlaceholder} />
                {[0, 1, 2, 3].map(i => (
                  <div className={d.compact} key={i}>
                    <span className={d.art} />
                    <div>
                      <span className={s.summaryPlaceholder} />
                      <span className={s.metaPlaceholder} />
                    </div>
                  </div>
                ))}
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
