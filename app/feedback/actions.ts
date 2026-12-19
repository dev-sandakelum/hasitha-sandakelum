"use server";

import { catalog, request, saveFeedback } from "./store";
import { cookies } from "next/headers";
import { createHash, randomUUID } from "node:crypto";
import { birthdayId, birthdayAnswers } from "./birthday";
import { forms } from "./forms";

function sessionHash(id: string, token: string) {
  return createHash("sha256").update(id + ":" + token).digest("hex");
}

export async function feedbackSubmitted(id: string) {
  if (!catalog.some(form => form.id === id)) throw Error("Unknown form");
  const jar = await cookies();
  const token = jar.get("feedback-session")?.value;
  if (!token) {
    jar.set("feedback-session", randomUUID(), {
      httpOnly: true, sameSite: "lax", path: "/feedback",
      secure: process.env.NODE_ENV === "production",
    });
    return false;
  }
  const rows = await request<{id:number}[]>(
    "feedback_responses?select=id&limit=1&form_id=eq." + encodeURIComponent(id) +
    "&session_hash=eq." + sessionHash(id, token)
  );
  return rows.length > 0;
}

export async function submitFeedback(data: FormData) {
  const id = data.get("id");
  const birthday = id === birthdayId;
  const answers = birthday ? birthdayAnswers(data) : null;
  if (birthday && !answers) return "Check your answers. Questions 1 and 3 are required.";
  const rating = Number(birthday ? answers?.q3 : data.get("rating"));
  const message = birthday ? JSON.stringify(answers) : data.get("message");
  if (typeof id !== "string" || (!birthday && !forms.some(form => form.id === id)))
    return "This form is unavailable.";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return "Choose a rating from 1 to 5.";
  if (typeof message !== "string" || !message.trim() || (!birthday && message.length > 2000))
    return "Enter a comment of up to 2,000 characters.";

  try {
    const token = (await cookies()).get("feedback-session")?.value;
    if (!token) return "Enable cookies and reload this form to submit feedback.";
    const saved = await saveFeedback(id, rating, message.trim(), sessionHash(id, token));
    return saved ? null : "This form is closed.";
  } catch {
    return "Your feedback could not be saved. Please try again.";
  }
}


