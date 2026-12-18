"use server";

import { mkdirSync } from "node:fs";
import { birthdayId, birthdayAnswers } from "./birthday";
import { forms } from "./forms";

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
    const sqlite = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");
    mkdirSync(".personalhq", { recursive: true, mode: 0o700 });
    const db = new sqlite.DatabaseSync(".personalhq/feedback.sqlite");
    try {
      db.exec(`CREATE TABLE IF NOT EXISTS responses (
        id INTEGER PRIMARY KEY, form_id TEXT NOT NULL, rating INTEGER NOT NULL,
        message TEXT NOT NULL, received_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`);
      db.prepare("INSERT INTO responses (form_id, rating, message) VALUES (?, ?, ?)")
        .run(id, rating, message.trim());
    } finally {
      db.close();
    }
    return null;
  } catch {
    return "Your feedback could not be saved. Please try again.";
  }
}

