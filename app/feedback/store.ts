import "server-only";
import { original } from "./defaults";
import { summarize, type AnalyticsRow } from "./analytics";
import {
  type Definition,
  type Draft,
  type Saved,
  definition,
  serialize,
  problem,
  validId,
  builtIn,
} from "./model";
import { InputError } from "../admin/sources/api";
import { imageObject } from "../admin/imageObject";

export async function request<T>(
  path: string,
  method = "GET",
  body?: object,
  preference = "return=representation",
): Promise<T> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key)
    throw new Error("Supabase feedback storage is not configured.");

  const response = await fetch(new URL("/rest/v1/" + path, url), {
    method,
    headers: {
      apikey: key,
      "Content-Type": "application/json",
      Prefer: preference,
    },
    body: body && JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Feedback storage request failed.");
  return response.json();
}

type Row = {
  id: string;
  closed: boolean;
  published: boolean;
  draft: Draft | null;
  live: Definition | null;
  revision: number;
  live_version: number;
};

export async function publicForm(id: string) {
  if (!validId(id)) return null;
  const [row] = await request<Pick<Row, "live" | "closed" | "live_version">[]>(
    "feedback_forms?select=closed,live,live_version&published=eq.true&id=eq." +
      id,
  );
  if (!row) return null;
  return {
    form: row.live ?? original(id),
    version: row.live_version,
    closed: row.closed,
  };
}

function editable(row: Row): Saved {
  const { id, revision, published } = row;
  if (row.draft) return { id, revision, published, draft: row.draft };
  const { blocks, ...details } = original(id);
  return {
    id,
    revision,
    published,
    draft: { ...details, source: serialize(blocks) },
  };
}

async function save(id: string, action: string, input: Saved) {
  if (!input || !Number.isSafeInteger(input.revision) || input.revision < -1)
    throw new InputError("Invalid revision.");
  const { draft, revision } = input;
  let form: Definition;
  try {
    form = definition(draft);
  } catch (e) {
    throw new InputError((e as Error).message);
  }
  const next = Math.max(1, revision + 1);
  const changes: Partial<Row> = { draft, revision: next };
  if (action === "feedback-publish") {
    const issue = problem(form);
    if (issue) throw new InputError(issue);
    const keys = new Set(
      form.blocks.flatMap((b) => b.options?.map((o) => o.image) ?? []),
    );
    for (const key of keys) {
      if (key && !builtIn(key)) {
        const file = await imageObject("feedback-images", id + "/" + key);
        await file.body?.cancel();
        if (!file.ok)
          throw new InputError("An option image is missing. Upload it again.");
      }
    }
    Object.assign(changes, { live: form, live_version: next, published: true });
  }
  if (action === "feedback-unpublish") changes.published = false;
  const [row] =
    revision === -1
      ? await request<Row[]>(
          "feedback_forms",
          "POST",
          { id, ...changes },
          "return=representation,resolution=ignore-duplicates",
        )
      : await request<Row[]>(
          "feedback_forms?id=eq." + id + "&revision=eq." + revision,
          "PATCH",
          changes,
        );
  if (row) return editable(row);
  const [current] = await request<Row[]>("feedback_forms?id=eq." + id);
  if (
    current &&
    current.revision === next &&
    current.draft?.source === draft.source &&
    current.draft.title === draft.title &&
    current.draft.intro === draft.intro &&
    current.draft.time === draft.time &&
    (action === "feedback-save" ||
      (action === "feedback-publish"
        ? current.live_version === next
        : !current.published))
  )
    return editable(current);
  throw new InputError(
    "This form changed elsewhere. Copy your changes and reopen the form before saving.",
  );
}

type Submission = {
  id: number;
  rating: number | null;
  message: string;
  received_at: string;
};

export async function manageFeedback(
  action: string,
  id: unknown,
  before: unknown,
  closed: unknown,
  input: Saved,
  archived: unknown,
  responseId: unknown,
) {
  if (action === "feedback-list") {
    const rows = await request<
      (Row & { active: { count: number }[]; archived: { count: number }[] })[]
    >(
      "feedback_forms?select=id,closed,published,revision,live_version,draft,active:feedback_responses(count),archived:feedback_responses(count)&active.archived=eq.false&archived.archived=eq.true&order=id",
    );
    return {
      forms: rows.map((row) => ({
        id: row.id,
        title: editable(row).draft.title || "Untitled form",
        closed: row.closed,
        published: row.published,
        changed: row.revision !== row.live_version,
        count: row.active[0]?.count ?? 0,
        archivedCount: row.archived[0]?.count ?? 0,
      })),
    };
  }
  if (!validId(id)) throw new InputError("Invalid form ID.");
  if (action === "feedback-edit") {
    const [row] = await request<Row[]>("feedback_forms?id=eq." + id);
    if (!row) throw new InputError("Form unavailable.");
    return editable(row);
  }
  if (
    ["feedback-save", "feedback-publish", "feedback-unpublish"].includes(action)
  )
    return save(id, action, input);
  if (action === "feedback-state") {
    if (typeof closed !== "boolean") throw new InputError("Invalid state.");
    const [row] = await request<Row[]>(
      "feedback_forms?id=eq." + id + "&published=eq.true",
      "PATCH",
      { closed },
    );
    if (row?.closed !== closed)
      throw new InputError("Refresh the list and retry.");
    return { closed };
  }
  if (action === "feedback-archive") {
    if (typeof archived !== "boolean" || typeof responseId !== "number" ||
        !Number.isSafeInteger(responseId) || responseId <= 0)
      throw new InputError("Invalid response or archive state.");
    const [row] = await request<{ archived: boolean }[]>(
      "feedback_responses?select=archived&form_id=eq." + id + "&id=eq." + responseId,
      "PATCH",
      { archived },
    );
    if (row?.archived !== archived) throw new InputError("Response unavailable. Refresh and retry.");
    return { archived };
  }
  if (action === "feedback-delete") {
    if (
      typeof responseId !== "number" ||
      !Number.isSafeInteger(responseId) ||
      responseId <= 0
    )
      throw new InputError("Invalid response.");
    const deleted = await request<{ id: number }[]>(
      "feedback_responses?select=id&form_id=eq." + id + "&id=eq." + responseId,
      "DELETE",
    );
    if (!deleted.length)
      throw new InputError("Response unavailable. Refresh and retry.");
    return { deleted: responseId };
  }
  if (action === "feedback-analytics") {
    const [form] = await request<Pick<Row, "live">[]>(
      "feedback_forms?select=live&id=eq." + id,
    );
    if (!form) throw new InputError("Form unavailable.");
    const rows: AnalyticsRow[] = [];
    let cursor = Number.MAX_SAFE_INTEGER;
    while (true) {
      const batch: AnalyticsRow[] = await request(
        "feedback_responses?select=id,rating,received_at,answers,message&form_id=eq." +
        id + "&archived=eq.false&order=id.desc&limit=250&id=lt." + cursor,
      );
      rows.push(...batch);
      if (batch.length < 250) break;
      cursor = batch[batch.length - 1].id;
    }
    return summarize(id, form.live ?? original(id), rows);
  }
  if (action === "feedback-responses") {
    const cursor = before ?? Number.MAX_SAFE_INTEGER;
    if (
      typeof cursor !== "number" ||
      !Number.isSafeInteger(cursor) ||
      cursor <= 0
    )
      throw new Error("Invalid cursor");
    const query = new URLSearchParams({
      select: "id,rating,message,received_at,answers,form_version",
      form_id: "eq." + id,
      archived: archived === true ? "eq.true" : "eq.false",
      id: "lt." + cursor,
      order: "id.desc",
      limit: "26",
    });
    const rows = await request<Submission[]>("feedback_responses?" + query);
    return { rows: rows.slice(0, 25), more: rows.length > 25 };
  }

  throw new InputError("Unknown operation.");
}
