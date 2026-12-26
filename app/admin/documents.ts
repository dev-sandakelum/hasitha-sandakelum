import "server-only";
import { randomUUID } from "node:crypto";
import { request } from "../feedback/store";

type Name = "accounts.v1" | "sources.json" | "projects.json";
type Row = { payload: string; revision: string };

// Preserve the original key because it also scopes account encryption.
export function documentId(name: Name) {
  return (
    "private/admin/" + (process.env.VERCEL_ENV || "development") + "/" + name
  );
}
export async function loadDocument(name: Name) {
  const [row] = await request<Row[]>(
    "admin_documents?select=revision,payload&id=eq." +
      encodeURIComponent(documentId(name)),
  );
  return row
    ? { payload: row.payload, version: JSON.stringify(row.revision) }
    : null;
}
export async function saveDocument(
  name: Name,
  payload: string,
  version: string,
) {
  const id = documentId(name);
  const revision = randomUUID();
  const rows = version
    ? await request<Row[]>(
        "admin_documents?select=revision&id=eq." +
          encodeURIComponent(id) +
          "&revision=eq." +
          encodeURIComponent(JSON.parse(version)),
        "PATCH",
        { revision, payload },
      )
    : await request<Row[]>(
        "admin_documents?select=revision",
        "POST",
        { id, payload, revision },
        "return=representation,resolution=ignore-duplicates",
      );
  if (rows.length !== 1)
    throw Object.assign(new Error("Document changed"), {
      name: "PreconditionFailed",
    });
  return JSON.stringify(revision);
}
