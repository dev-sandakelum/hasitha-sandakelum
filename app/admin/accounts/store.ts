import "server-only";
import { createDecipheriv, hkdfSync } from "node:crypto";
import { documentId, loadDocument } from "../documents";
import { initial, inventory } from "./model";

export function accountKey() {
  return Buffer.from(
    hkdfSync(
      "sha256",
      Buffer.from(process.env.PERSONALHQ_DATA_KEY!, "hex"),
      documentId("accounts.v1"),
      "accounts",
      32,
    ),
  );
}
export async function loadAccounts() {
  const secret = accountKey();

  const file = await loadDocument("accounts.v1");
  if (!file) return { ...initial(), version: "" };
  const raw = Buffer.from(file.payload, "base64");
  const decipher = createDecipheriv("aes-256-gcm", secret, raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  const data = inventory.parse(
    JSON.parse(
      Buffer.concat([
        decipher.update(raw.subarray(28)),
        decipher.final(),
      ]).toString(),
    ),
  );
  return { ...data, version: file.version };
}
