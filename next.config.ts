import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      "/admin",
      "/admin/sources",
      "/admin/cv",
      "/admin/feedback-image",
      "/site-links",
      "/feedback",
      "/loading",
      "/cv",
      "/portfolio/Hasitha-Sandakelum-CV.pdf",
    ].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
