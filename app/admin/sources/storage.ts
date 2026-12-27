import "server-only";
import { loadDocument, saveDocument } from "../documents";
import { InputError } from "./api";

type Row = { id: string; enabled: number; version: number; data: string };
const conflict = () => new InputError("Sources changed. Reload and retry.");

export async function openSources() {
  const file = await loadDocument("sources.json");
  const rows: Row[] = file ? JSON.parse(file.payload) : [];
  const original = JSON.stringify(rows);
  return {
    rows,
    async save(backgroundRefresh = false): Promise<Row[]> {
      const Body = JSON.stringify(rows);
      if (original === Body) return rows;
      try {
        await saveDocument("sources.json", Body, file?.version ?? "");
        return rows;
      } catch (error) {
        if (error instanceof Error && error.name === "PreconditionFailed") {
          // Another tab may have refreshed the feed or marked an item read
          // during the upstream fetch. Never overwrite its newer snapshot.
          if (backgroundRefresh) return (await openSources()).rows;
          throw conflict();
        }
        throw error;
      }
    },
  };
}
