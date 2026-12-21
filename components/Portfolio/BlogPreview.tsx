"use client";

import { ArrowRight } from "lucide-react";
import { uploadedImage } from "@/app/blogs/images";
import type { Post } from "@/app/blogs/store";
import SiteLink from "../SiteLink";
import s from "./portfolio.module.css";
import styles from "./blogPreview.module.css";

export default function BlogPreview({ posts }: {
  posts: Pick<Post, "id" | "title" | "cover">[];
}) {
  return (
    <section id="blogs" className={s.section} aria-labelledby="latest-posts">
      <div className={s.wrap}>
        <div className={styles.heading}>
          <div className={s.title}>
            <span>Blog</span>
            <h2 id="latest-posts">Latest <em>posts.</em></h2>
          </div>
          <SiteLink name="blogs">All posts <ArrowRight size={17} /></SiteLink>
        </div>
        <div className={styles.gallery} data-count={posts.length}>
          {posts.map(({ id, cover, title }) => (
            <a key={id} href={"/blogs?id=" + id}>
              {(uploadedImage(cover, id) || /^https:\/\//i.test(cover)) && (
                // eslint-disable-next-line @next/next/no-img-element -- Covers include external HTTPS sources.
                <img src={cover} alt="" loading="lazy" referrerPolicy="no-referrer"
                  onError={event => { event.currentTarget.hidden = true; }} />
              )}
              <h3>{title}</h3>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
