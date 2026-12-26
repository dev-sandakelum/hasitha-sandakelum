import Portfolio from "@/components/Portfolio";
import ProjectCards from "@/components/Portfolio/ProjectCards";
import {projects} from "./admin/projects/store";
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

async function FeaturedProjects(){
  await io();
  const data=await projects().catch(()=>null);
  if(!data)return <p>Projects are temporarily unavailable.</p>;
  const items=data.items.filter(p=>p.visible);
  return items.length?<ProjectCards items={items}/>:<p>No featured projects yet.</p>;
}

export default function PortfolioPage() {
  return (
    <>
      <Suspense fallback={null}>
        <Profile />
      </Suspense>
      <Portfolio
        projects={<Suspense fallback={null}><FeaturedProjects/></Suspense>}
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
