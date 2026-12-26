import { NextRequest } from "next/server";
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  hkdfSync,
} from "node:crypto";
import {
  GetObjectCommand,
  PutObjectCommand,
  NoSuchKey,
} from "@aws-sdk/client-s3";
import { z } from "zod";
import { authorized } from "../owner";
import { storage } from "@/lib/r2";
import { initial, inventory } from "./model";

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
    const r = storage();
    if (!r) throw Error();
    const params = {
      Bucket: r.bucket,
      Key:
        "private/admin/" +
        (process.env.VERCEL_ENV || "development") +
        "/accounts.v1",
    };
    const secret = Buffer.from(
      hkdfSync(
        "sha256",
        Buffer.from(process.env.PERSONALHQ_DATA_KEY!, "hex"),
        params.Key,
        "accounts",
        32,
      ),
    );
    const options = { abortSignal: AbortSignal.timeout(12000) };
    if ("load" in input.data) {
      try {
        const file = await r.client.send(new GetObjectCommand(params), options);
        if (!file.Body || !file.ETag) throw Error();
        const raw = Buffer.from(await file.Body.transformToByteArray());
        const decipher = createDecipheriv(
          "aes-256-gcm",
          secret,
          raw.subarray(0, 12),
        );
        decipher.setAuthTag(raw.subarray(12, 28));
        const data = inventory.parse(
          JSON.parse(
            Buffer.concat([
              decipher.update(raw.subarray(28)),
              decipher.final(),
            ]).toString(),
          ),
        );
        return reply({ ...data, version: file.ETag });
      } catch (e) {
        if (e instanceof NoSuchKey) return reply({ ...initial(), version: "" });
        throw e;
      }
    }
    const { version, data } = input.data;
    const iv = randomBytes(12),
      cipher = createCipheriv("aes-256-gcm", secret, iv);
    const bytes = Buffer.concat([
      cipher.update(JSON.stringify(data)),
      cipher.final(),
    ]);
    const file = await r.client.send(
      new PutObjectCommand({
        ...params,
        Body: Buffer.concat([iv, cipher.getAuthTag(), bytes]),
        ...(version ? { IfMatch: version } : { IfNoneMatch: "*" }),
      }),
      options,
    );
    if (!file.ETag) throw Error();
    return reply({ ...data, version: file.ETag });
  } catch (e) {
    return reply(
      { error: "Account inventory unavailable." },
      e instanceof Error && e.name === "PreconditionFailed" ? 409 : 503,
    );
  }
}
