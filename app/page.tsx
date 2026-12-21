import Portfolio from "@/components/Portfolio";
import { Suspense } from "react";
import { io } from "next/cache";
import { latestPreviews } from "./blogs/store";
import BlogPreview from "@/components/Portfolio/BlogPreview";

export const metadata = { title: "Hasitha Sandakelum | Full-stack Developer" };

async function LatestPosts() {
  await io();
  const posts = await latestPreviews().catch(() => []);
  return posts.length ? <BlogPreview posts={posts} /> : null;
}

export default function PortfolioPage() {
  return (
    <Portfolio>
      <Suspense fallback={null}>
        <LatestPosts />
      </Suspense>
    </Portfolio>
  );
}
