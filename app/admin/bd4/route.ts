import { createDecipheriv } from "node:crypto";
import type { NextRequest } from "next/server";
import { authorized } from "../owner";
import roster from "./roster.json";

export function POST(request: NextRequest) {
  if (!authorized(request)) return new Response(null, { status: 401 });
  try {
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
