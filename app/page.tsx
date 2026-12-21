import Portfolio from "@/components/Portfolio";
import { Suspense } from "react";
import { io } from "next/cache";
import { latestPreviews } from "./blogs/store";
import BlogPreview from "@/components/Portfolio/BlogPreview";
import { publicPhotos } from "./admin/memories/store";
import SpeakerMemories from "@/components/Portfolio/SpeakerMemories";

import { siteLinks } from "./site-links/store";
import {
  homeDescription,
  homeTitle,
  JsonLd,
  origin,
  owner,
  pageMetadata,
  person,
} from "./seo";

export const metadata = pageMetadata(homeTitle, homeDescription, origin + "/");

async function Profile() {
  await io();
  const links = await siteLinks().catch(() => null);
  const sameAs =
    links &&
    [
      links.linkedin,
      links.github,
      links.youtube,
      links.x,
      links.instagram,
      links.threads,
    ].filter(Boolean);
  return (
    <JsonLd
      data={{
        "@graph": [
          {
            "@type": "WebSite",
            "@id": origin + "/#website",
            name: owner,
            url: origin + "/",
          },
          {
            "@type": "ProfilePage",
            name: homeTitle,
            description: homeDescription,
            url: origin + "/",
            isPartOf: { "@id": origin + "/#website" },
            mainEntity: {
              ...person,
              sameAs: sameAs?.length ? sameAs : undefined,
            },
          },
        ],
      }}
    />
  );
}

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
    <>
      <Suspense fallback={null}>
        <Profile />
      </Suspense>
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
    </>
  );
}
