import "server-only";
import { birthdayId } from "./birthday";
import { forms } from "./forms";

export const catalog = [...forms, { id: birthdayId, title: "9th Batch Birthday Posts: Quick Feedback" }];

export async function request<T>(path: string, method = "GET", body?: object, preference = "return=representation"): Promise<T> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Supabase feedback storage is not configured.");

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

export async function isClosed(id: string) {
  const [row] = await request<{closed: boolean}[]>(
    "feedback_forms?select=closed&id=eq." + encodeURIComponent(id)
  );
  if (!row) throw new Error("Missing form.");
  return row.closed;
}

export function saveFeedback(id: string, rating: number, message: string, session: string) {
  return request<boolean>("rpc/submit_session_feedback", "POST", {
    p_form: id, p_rating: rating, p_message: message, p_session: session,
  });
}

type FormState = { id: string; closed: boolean; feedback_responses: { count: number }[] };
type Submission = { id: number; rating: number; message: string; received_at: string };

export async function manageFeedback(action: string, id: unknown, before: unknown, closed: unknown) {
  if (action !== "feedback-list" && !catalog.some(form => form.id === id))
    throw new Error("Unknown form");

  if (action === "feedback-state") {
    if (typeof closed !== "boolean") throw new Error("Invalid state");
    const rows = await request<{closed:boolean}[]>(
      "feedback_forms?id=eq." + encodeURIComponent(String(id)), "PATCH", { closed }
    );
    if (rows[0]?.closed !== closed) throw new Error("Update failed");
  }
  if (action === "feedback-responses") {
    const cursor = before ?? Number.MAX_SAFE_INTEGER;
    if (typeof cursor !== "number" || !Number.isSafeInteger(cursor) || cursor <= 0)
      throw new Error("Invalid cursor");
    const query = new URLSearchParams({
      select: "id,rating,message,received_at",
      form_id: "eq." + id,
      id: "lt." + cursor,
      order: "id.desc",
      limit: "26",
    });
    const rows = await request<Submission[]>("feedback_responses?" + query);
    return { rows: rows.slice(0, 25), more: rows.length > 25 };
  }
  const states = await request<FormState[]>("feedback_forms?select=id,closed,feedback_responses(count)");
  return { forms: catalog.map(({id, title}) => {
    const state = states.find(row => row.id === id);
    if (!state) throw new Error("Missing form.");
    return { id, title, closed: state.closed, count: state.feedback_responses[0]?.count ?? 0 };
  }) };
}
