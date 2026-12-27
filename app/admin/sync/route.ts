import type { NextRequest } from "next/server";
import { request } from "../../feedback/store";
import { documentId } from "../documents";
import { authorized } from "../owner";

export async function GET(req: NextRequest) {
  const headers = { "Cache-Control": "private, no-store" };
  if (!authorized(req)) return new Response(null, { status: 401, headers });
  try {
    const tokens = await request<Record<string, string>>("rpc/admin_versions");
    const versions = {
      Accounts: tokens[documentId("accounts.v1")],
      Projects: tokens[documentId("projects.json")],
      Sources: tokens[documentId("sources.json")],
      Birthdays: tokens[documentId("bd4-roster.v1")],
      "To-do": tokens["To-do"],
      Feedback: tokens.Feedback,
      Blogs: tokens.Blogs,
      Memories: tokens.Memories,
      Links: tokens.Links,
      CV: tokens.CV,
      BD4: tokens.BD4,
    };
    return Response.json({ versions }, { headers });
  } catch {
    return Response.json({ error: "Sync unavailable." }, { status: 503, headers });
  }
}
