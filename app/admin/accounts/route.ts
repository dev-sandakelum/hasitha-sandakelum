import { NextRequest } from "next/server";
import { createCipheriv, randomBytes } from "node:crypto";
import { saveDocument } from "../documents";
import { accountKey, loadAccounts } from "./store";
import { z } from "zod";
import { authorized } from "../owner";

import { inventory } from "./model";

const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const schema = z.union([
  z.object({ load: z.literal(true) }).strict(),
  z
    .object({
      data: inventory,
      version: z.string().regex(/^(?:"[a-f0-9-]+")?$/i),
    })
    .strict(),
]);
export async function POST(req: NextRequest) {
  if (!authorized(req)) return reply({ error: "Sign in again." }, 401);
  const input = schema.safeParse(await req.json().catch(() => null));
  if (!input.success)
    return reply({ error: "Check account fields and connections." }, 400);
  try {
    if ("load" in input.data) return reply(await loadAccounts());
    const secret = accountKey();
    const { version, data } = input.data;
    const iv = randomBytes(12),
      cipher = createCipheriv("aes-256-gcm", secret, iv);
    const bytes = Buffer.concat([
      cipher.update(JSON.stringify(data)),
      cipher.final(),
    ]);
    const saved = await saveDocument(
      "accounts.v1",
      Buffer.concat([iv, cipher.getAuthTag(), bytes]).toString("base64"),
      version,
    );
    return reply({ ...data, version: saved });
  } catch (e) {
    return reply(
      { error: "Account inventory unavailable." },
      e instanceof Error && e.name === "PreconditionFailed" ? 409 : 503,
    );
  }
}
