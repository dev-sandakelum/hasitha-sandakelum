import "server-only";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  NoSuchKey,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

type ImageFolder = "blog-images" | "speaker-memories" | "bdposts" | "projects";

export function isPostKey(key: unknown): key is string {
  return (
    typeof key === "string" &&
    /^bdposts\/[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.webp$/.test(
      key,
    )
  );
}

export async function postImage(key: string, operation: "check" | "sign") {
  const r2 = storage();
  if (!r2 || !isPostKey(key)) throw Error("Invalid post image configuration.");
  const params = { Bucket: r2.bucket, Key: key };
  if (operation === "check") {
    await r2.client.send(new HeadObjectCommand(params), {
      abortSignal: AbortSignal.timeout(10000),
    });
    return;
  }
  return getSignedUrl(r2.client, new GetObjectCommand(params), {
    expiresIn: 600,
  });
}

let client: S3Client | undefined;

export async function deleteSpeakerImages(id: string) {
  const r2 = storage();
  if (!r2) throw Error("Cloudflare R2 is not configured.");
  for (const suffix of [".webp", "-thumb.webp"]) {
    await r2.client.send(
      new DeleteObjectCommand({
        Bucket: r2.bucket,
        Key: "speaker-memories/" + id + suffix,
      }),
      { abortSignal: AbortSignal.timeout(15000) },
    );
  }
}

export function storage() {
  const account = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  if (!account || !accessKeyId || !secretAccessKey || !bucket) return null;
  if (!/^[a-f0-9]{32}$/i.test(account)) throw Error("Invalid R2 account ID.");
  client ??= new S3Client({
    region: "auto",
    endpoint: "https://" + account + ".r2.cloudflarestorage.com",
    credentials: { accessKeyId, secretAccessKey },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return { client, bucket };
}

export async function putImage(
  folder: ImageFolder,
  key: string,
  body: Uint8Array,
) {
  const r2 = storage();
  if (!r2) throw Error("Cloudflare R2 is not configured.");
  await r2.client.send(
    new PutObjectCommand({
      Bucket: r2.bucket,
      Key: folder + "/" + key + ".webp",
      Body: body,
      ContentType: "image/webp",
      CacheControl: "private, no-store",
    }),
    { abortSignal: AbortSignal.timeout(15000) },
  );
}

export async function getImage(folder: ImageFolder, key: string) {
  const r2 = storage();
  if (!r2) return null;
  try {
    const { Body } = await r2.client.send(
      new GetObjectCommand({
        Bucket: r2.bucket,
        Key: folder + "/" + key + ".webp",
      }),
      { abortSignal: AbortSignal.timeout(15000) },
    );
    if (!Body) throw Error("Missing R2 image body.");
    return new Response(Body.transformToWebStream());
  } catch (error) {
    if (error instanceof NoSuchKey) return null;
    throw error;
  }
}
