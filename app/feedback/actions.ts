"use server";

import { saveFeedback } from "./store";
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
    const saved = await saveFeedback(id, rating, message.trim());
    return saved ? null : "This form is closed.";
  } catch {
    return "Your feedback could not be saved. Please try again.";
  }
}


