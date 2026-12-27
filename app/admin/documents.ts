import "server-only";
import { randomUUID } from "node:crypto";
import { request } from "../feedback/store";

type Name = "accounts.v1" | "sources.json" | "projects.json" | "bd4-roster.v1";
type Row = { payload: string; revision: string };

// All deployments share the live namespace. This exact prefix also scopes
// the encryption key for existing accounts, so it must not vary by host.
export function documentId(name: Name) {
  return "private/admin/production/" + name;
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
