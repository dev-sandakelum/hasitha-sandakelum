import { createDecipheriv } from "node:crypto";
import type { NextRequest } from "next/server";
import { authorized } from "../owner";
import { loadDocument } from "../documents";

export async function POST(request: NextRequest) {
  if (!authorized(request)) return new Response(null, { status: 401 });
  try {
    const file = await loadDocument("bd4-roster.v1");
    if (!file) throw new Error("Missing BD4 roster");
    const roster = JSON.parse(file.payload);
    const decipher = createDecipheriv(
      "aes-256-gcm",
      Buffer.from(process.env.PERSONALHQ_DATA_KEY!, "hex"),
      Buffer.from(roster.iv, "base64"),
    );
    decipher.setAuthTag(Buffer.from(roster.tag, "base64"));
    const data = Buffer.concat([
      decipher.update(Buffer.from(roster.data, "base64")),
      decipher.final(),
    ]);
    return Response.json(JSON.parse(data.toString()), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
