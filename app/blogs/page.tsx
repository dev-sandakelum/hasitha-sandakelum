import { Suspense } from "react";
import { io } from "next/cache";
import { siteLinks } from "../site-links/store";
import { defaults } from "../site-links/model";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Article from "./Article";
import BlogIndex from "./BlogIndex";
import { published, validId } from "./store";
import s from "./blog.module.css";
import d from "./index.module.css";

export const metadata = {
  title: "Blogs | Hasitha Sandakelum",
  description: "Writing by Hasitha Sandakelum",
};
type Props = {
  searchParams: Promise<{ id?: string | string[]; page?: string | string[] }>;
};
async function BlogContent({ searchParams }: Props) {
  await io();
  const { id, page } = await searchParams;
  if (id !== undefined && !validId(id)) notFound();
  const n =
    typeof page === "string" && /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1;
  return (
    <Suspense fallback={<BlogSkeleton article={!!id} />}>
      <PublishedContent id={id} n={n} />
    </Suspense>
  );
}

async function PublishedContent({ id, n }: { id?: string; n: number }) {
  const [posts, links] = await Promise.all([
    published(id, n).catch(() => null),
    siteLinks().catch(() => defaults),
  ]);
  if (id && posts?.length === 0) notFound();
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
        {!posts ? <p>Posts are temporarily unavailable. Please try again later.</p>
          : id ? <>
            {links.blogs && <a className={s.back} href={links.blogs}>
              <ArrowLeft size={15} /> All posts
            </a>}
            <Article post={posts[0]} publicPage />
          </> : <BlogIndex posts={posts.slice(0,10)} page={n} hasNext={posts.length>10} />}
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
