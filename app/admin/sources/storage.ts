import "server-only";
import { mkdirSync } from "node:fs";
import { GetObjectCommand, NoSuchKey, PutObjectCommand } from "@aws-sdk/client-s3";
import { storage } from "../../../lib/r2";
import { InputError } from "./api";

type Row = { id: string; enabled: number; version: number; data: string };
const conflict = () => new InputError("Sources changed. Reload and retry.");

export async function openSources() {
  if (!process.env.VERCEL) return localSources();
  const r2 = storage();
  if (!r2) throw Error("Missing source storage");
  const params = {
    Bucket: r2.bucket,
    Key: "private/admin/" + (process.env.VERCEL_ENV || "development") + "/sources.json",
  };
  let rows: Row[] = [];
  let etag: string | undefined;
  try {
    const file = await r2.client.send(new GetObjectCommand(params), {
      abortSignal: AbortSignal.timeout(8000),
    });
    if (!file.Body || !file.ETag) throw Error("Invalid source file");
    rows = JSON.parse(await file.Body.transformToString());
    etag = file.ETag;
  } catch (error) {
    if (!(error instanceof NoSuchKey)) throw error;
  }
  const original = JSON.stringify(rows);
  return {
    rows,
    close() {},
    async save() {
      const Body = JSON.stringify(rows);
      if (original === Body) return;
      try {
        await r2.client.send(new PutObjectCommand({
          ...params, Body, ContentType: "application/json",
          ...(etag ? { IfMatch: etag } : { IfNoneMatch: "*" }),
        }), { abortSignal: AbortSignal.timeout(8000) });
      } catch (error) {
        if (error instanceof Error && error.name === "PreconditionFailed") throw conflict();
        throw error;
      }
    },
  };
}

function localSources() {
  const sqlite = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");
  mkdirSync(".personalhq", {recursive:true,mode:0o700});
  const db = new sqlite.DatabaseSync(".personalhq/sources.sqlite");
  try {
    db.exec("CREATE TABLE IF NOT EXISTS sources(id TEXT PRIMARY KEY, enabled INTEGER, version INTEGER, data TEXT)");
    const rows = db.prepare("SELECT * FROM sources").all() as Row[];
    const initial = new Map(rows.map(row => [row.id, {...row}]));
    return {
      rows,
      close: () => db.close(),
      async save() {
        db.exec("BEGIN IMMEDIATE");
        try {
          for (const row of rows) {
            const old = initial.get(row.id);
            if (old?.data === row.data && old.enabled === row.enabled) continue;
            const result = old
              ? db.prepare("UPDATE sources SET data=?,enabled=?,version=version+1 WHERE id=? AND version=?")
                  .run(row.data,row.enabled,row.id,old.version)
              : db.prepare("INSERT OR IGNORE INTO sources VALUES (?,?,0,?)").run(row.id,row.enabled,row.data);
            if (!result.changes) throw conflict();
          }
          db.exec("COMMIT");
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
      },
    };
  } catch (error) {
    db.close();
    throw error;
  }
}
