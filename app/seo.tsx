import "server-only";
import type { Metadata } from "next";

export const owner = "Hasitha Sandakelum";
export const origin = new URL(
  process.env.SITE_URL || "https://hasithasandakelum.tech",
).origin;
export const homeTitle = owner + " | Full-stack Developer in Sri Lanka";
export const homeDescription =
  "Hasitha Sandakelum is a full-stack developer, ICT undergraduate at the University of Ruhuna, and Microsoft Student Ambassador building web tools for students.";
export const person = {
  "@type": "Person",
  "@id": origin + "/#person",
  name: owner,
  url: origin + "/",
  jobTitle: "Full-stack Developer",
  image: origin + "/portfolio/assets/hasitha-glass.webp",
};

export const blogUrl = (page: number) =>
  origin + "/blogs" + (page > 1 ? "?page=" + page : "");
export const postUrl = (id: string) => origin + "/blogs?id=" + id;

export function pageMetadata(
  title: string,
  description: string,
  url: string,
  article?: { image?: string; publishedTime?: string; modifiedTime: string },
): Metadata {
  const images = article?.image
    ? [article.image]
    : [
        {
          url: origin + "/share.png",
          width: 1200,
          height: 630,
          alt: homeTitle,
        },
      ];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      images,
      siteName: owner,
      locale: "en_US",
      ...(article
        ? {
            type: "article",
            publishedTime: article.publishedTime,
            modifiedTime: article.modifiedTime,
            authors: [owner],
          }
        : { type: "website" }),
    },
    twitter: { card: "summary_large_image", title, description, images },
    robots: { index: true, follow: true, "max-image-preview": "large" },
  };
}

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify({ "@context": "https://schema.org", ...data });
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json.replace(/</g, "\\u003c") }}
    />
  );
}
