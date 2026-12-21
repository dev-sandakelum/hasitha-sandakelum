import Portfolio from "@/components/Portfolio";
import { Suspense } from "react";
import { io } from "next/cache";
import { latestPreviews } from "./blogs/store";
import BlogPreview from "@/components/Portfolio/BlogPreview";
import { publicPhotos } from "./admin/memories/store";
import SpeakerMemories from "@/components/Portfolio/SpeakerMemories";

export const metadata = { title: "Hasitha Sandakelum | Full-stack Developer" };

async function LatestPosts() {
  await io();
  const posts = await latestPreviews().catch(() => []);
  return posts.length ? <BlogPreview posts={posts} /> : null;
}

async function Memories() {
  await io();
  const photos = await publicPhotos().catch(() => []);
  return photos.length ? <SpeakerMemories photos={photos} /> : null;
}

export default function PortfolioPage() {
  return (
    <Portfolio
      memories={
        <Suspense fallback={null}>
          <Memories />
        </Suspense>
      }
    >
      <Suspense fallback={null}>
        <LatestPosts />
      </Suspense>
    </Portfolio>
  );
}
