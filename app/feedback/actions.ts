"use server";

import { publicForm, request } from "./store";
import { cookies } from "next/headers";
import { createHash, randomUUID } from "node:crypto";
import { readAnswers, validId } from "./model";

function sessionHash(id: string, token: string) {
  return createHash("sha256")
    .update(id + ":" + token)
    .digest("hex");
}

export async function feedbackSubmitted(id: string) {
  if (!validId(id)) throw Error("Unknown form");
  const jar = await cookies();
  const token = jar.get("feedback-session")?.value;
  if (!token) {
    jar.set("feedback-session", randomUUID(), {
      httpOnly: true,
      sameSite: "lax",
      path: "/feedback",
      secure: process.env.NODE_ENV === "production",
    });
    return false;
  }
  const rows = await request<{ id: number }[]>(
    "feedback_responses?select=id&limit=1&form_id=eq." +
      encodeURIComponent(id) +
      "&session_hash=eq." +
      sessionHash(id, token),
  );
  return rows.length > 0;
}

export async function submitFeedback(data: FormData) {
  const id = data.get("id");

  if (!validId(id)) return "This form is unavailable.";
  const outdated =
    "This form has changed. Reload to answer the latest version.";
  try {
    const token = (await cookies()).get("feedback-session")?.value;
    if (!token)
      return "Enable cookies and reload this form to submit feedback.";
    const current = await publicForm(id);
    if (!current || current.closed) return "This form is closed.";
    if (data.get("version") !== String(current.version)) return outdated;
    let response;
    try {
      response = readAnswers(current.form, data);
    } catch (e) {
      return (e as Error).message;
    }
    const result = await request<string>(
      "rpc/submit_versioned_feedback",
      "POST",
      {
        p_form: id,
        p_version: current.version,
        p_session: sessionHash(id, token),
        p_rating: response.rating,
        p_answers: response.answers,
      },
    );
    if (result === "outdated") return outdated;
    return result === "saved" ? null : "This form is closed.";
  } catch {
    return "Your feedback could not be saved. Please try again.";
  }
}
