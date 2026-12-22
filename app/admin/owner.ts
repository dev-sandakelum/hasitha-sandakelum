import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";

export function ownerSession(req: NextRequest) {
  const token = process.env.PERSONALHQ_OWNER_TOKEN;
  const key = Buffer.from(process.env.PERSONALHQ_DATA_KEY || "", "hex");
  if (!token || key.length !== 32) return false;
  const cookie = req.cookies.get(req.nextUrl.pathname.startsWith("/api/") ? "phq-api" : "phq")?.value || "";
  const expiry = cookie.split(".")[0];
  const expected =
    expiry +
    "." +
    createHmac("sha256", key)
      .update(token + ":" + expiry)
      .digest("hex");
  return (
    Number(expiry) > Date.now() &&
    Buffer.byteLength(cookie) === Buffer.byteLength(expected) &&
    timingSafeEqual(Buffer.from(cookie), Buffer.from(expected))
  );
}

export function authorized(req: NextRequest) {
  return req.headers.get("x-personalhq") === "1" && ownerSession(req);
}
