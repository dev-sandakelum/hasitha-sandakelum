import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createElement as h } from "react";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { origin, owner } from "../seo";

export async function GET() {
  const assets = join(process.cwd(), "public/portfolio/assets");
  const [font, portrait] = await Promise.all([
    readFile(join(assets, "inter-bold.ttf")),
    sharp(join(assets, "hasitha-glass.webp")).resize(630).png().toBuffer(),
  ]);
  return new ImageResponse(
    h(
      "div",
      {
        style: {
          display: "flex",
          width: "100%",
          height: "100%",
          alignItems: "center",
          background: "#ffffff",
          color: "#101218",
          fontFamily: "Inter",
          fontWeight: 700,
        },
      },
      h(
        "div",
        {
          style: { display: "flex", flexDirection: "column", paddingLeft: 72 },
        },
        h(
          "div",
          { style: { fontSize: 27, color: "#244eea", marginBottom: 40 } },
          new URL(origin).hostname,
        ),
        h(
          "div",
          {
            style: {
              fontSize: 86,
              letterSpacing: -5,
              lineHeight: 1.07,
              width: 560,
            },
          },
          owner,
        ),
        h(
          "div",
          { style: { marginTop: 36, fontSize: 31, color: "#40506c" } },
          "Full-stack Developer · Sri Lanka",
        ),
      ),
      h("img", {
        src: "data:image/png;base64," + portrait.toString("base64"),
        width: 630,
        height: 630,
        style: { position: "absolute", right: -35, bottom: 0 },
      }),
    ),
    {
      width: 1200,
      height: 630,
      fonts: [{ name: "Inter", data: font, weight: 700 }],
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
    },
  );
}
