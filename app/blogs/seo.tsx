import type { Metadata } from "next";
import { fromMarkdown } from "mdast-util-from-markdown";
import type { Nodes } from "mdast";
import {
  blogUrl,
  JsonLd,
  origin,
  owner,
  pageMetadata,
  person,
  postUrl,
} from "../seo";
import { uploadedImage } from "./images";
import { pageSize, type Post } from "./store";

function plainText(node: Nodes): string {
  if (node.type === "html") return "";
  if ("children" in node) return node.children.map(plainText).join("");
  return "value" in node ? node.value : "";
}

function description(post: Post) {
  let text = post.summary.trim();
  if (!text) {
    const body = post.body.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "");
    text =
      fromMarkdown(body)
        .children.filter((node) => node.type === "paragraph")
        .map(plainText)
        .find((line) => line.trim() && !line.startsWith("{{links:")) ||
      post.title;
  }
  text = text.replace(/\s+/g, " ").trim();
  return text.length > 160
    ? text.slice(0, 157).replace(/\s+\S*$/, "") + "…"
    : text;
}

function cover(post: Post) {
  if (uploadedImage(post.cover, post.id)) return origin + post.cover;
  if (/^https:\/\//i.test(post.cover) && URL.canParse(post.cover))
    return post.cover;
}

export function blogMetadata(
  posts: Post[],
  page: number,
  article: boolean,
): Metadata {
  if (article) {
    const post = posts[0];
    return pageMetadata(
      post.title + " | " + owner,
      description(post),
      postUrl(post.id),
      {
        image: cover(post),
        publishedTime: post.published_at ?? undefined,
        modifiedTime: post.updated_at,
      },
    );
  }
  const suffix = page > 1 ? " – Page " + page : "";
  return {
    ...pageMetadata(
      "Blog" + suffix + " | " + owner,
      "Read Hasitha Sandakelum’s articles about building software, learning web development and working with cloud technology.",
      blogUrl(page),
    ),
    pagination: {
      previous: page > 1 ? blogUrl(page - 1) : undefined,
      next: posts.length > pageSize ? blogUrl(page + 1) : undefined,
    },
  };
}

export function BlogSchema({
  posts,
  page,
  article,
}: {
  posts: Post[];
  page: number;
  article: boolean;
}) {
  if (!article)
    return (
      <JsonLd
        data={{
          "@type": "Blog",
          name: owner + " Blog",
          url: blogUrl(page),
          author: person,
          blogPost: posts.slice(0, pageSize).map((post) => ({
            "@type": "BlogPosting",
            headline: post.title,
            url: postUrl(post.id),
            datePublished: post.published_at,
            image: cover(post),
            author: person,
          })),
        }}
      />
    );
  const post = posts[0];
  const url = postUrl(post.id);
  return (
    <JsonLd
      data={{
        "@graph": [
          {
            "@type": "BlogPosting",
            headline: post.title,
            description: description(post),
            url,
            mainEntityOfPage: url,
            image: cover(post),
            author: person,
            datePublished: post.published_at,
            dateModified: post.updated_at,
            inLanguage: "en",
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: origin + "/",
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "Blog",
                item: blogUrl(1),
              },
              { "@type": "ListItem", position: 3, name: post.title, item: url },
            ],
          },
        ],
      }}
    />
  );
}
