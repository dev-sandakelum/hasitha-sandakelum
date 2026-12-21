import type { MetadataRoute } from "next";
import { io } from "next/cache";
import { request } from "./feedback/store";
import { blogUrl, origin, postUrl } from "./seo";
import { pageSize } from "./blogs/store";

type Entry = { id: string; updated_at: string };

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await io();
  const entries: MetadataRoute.Sitemap = [
    { url: origin + "/" },
    { url: blogUrl(1) },
  ];
  const batch = 100;
  for (let offset = 0; ; offset += batch) {
    const posts = await request<Entry[]>(
      "blog_posts?status=eq.published&select=id,updated_at&order=published_at.desc,id.desc&limit=" +
        batch +
        "&offset=" +
        offset,
    );
    posts.forEach((post, i) => {
      const position = offset + i;
      if (position > 0 && position % pageSize === 0)
        entries.push({ url: blogUrl(position / pageSize + 1) });
      entries.push({ url: postUrl(post.id), lastModified: post.updated_at });
    });
    if (posts.length < batch) return entries;
  }
}
