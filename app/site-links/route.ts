import { siteLinks } from "./store";
import { defaults } from "./model";
import { connection } from "next/server";

export async function GET() {
  await connection();
  return Response.json(await siteLinks().catch(() => defaults), {
    headers: { "Cache-Control": "no-store" },
  });
}
