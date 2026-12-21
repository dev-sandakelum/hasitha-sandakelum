import type { MetadataRoute } from "next";
import { origin } from "./seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin/sources", "/admin/cv", "/admin/feedback-image"],
    },
    sitemap: origin + "/sitemap.xml",
  };
}
