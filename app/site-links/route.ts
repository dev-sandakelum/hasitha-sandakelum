import { siteLinks } from "./store";
import { defaults, heroKeys } from "./model";
import { connection } from "next/server";

export async function GET() {
  await connection();
  return Response.json(await siteLinks().catch(() => ({ ...defaults, hiddenInHero: heroKeys })), {
    headers: { "Cache-Control": "no-store" },
  });
}
