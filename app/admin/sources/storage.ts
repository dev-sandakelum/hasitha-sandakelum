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
    async save() {
      const Body = JSON.stringify(rows);
      if (original === Body) return;
      try {
        await saveDocument("sources.json", Body, file?.version ?? "");
      } catch (error) {
        if (error instanceof Error && error.name === "PreconditionFailed")
          throw conflict();
        throw error;
      }
    },
  };
}
