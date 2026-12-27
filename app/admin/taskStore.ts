import "server-only";
import { request } from "../feedback/store";
import { sameTask, validTask, type Change } from "./assistant/model";

// Manual edits and approved assistant changes have identical preconditions.
export async function changeTask({ action, task, before }: Change) {
  if (!validTask(task) || !["add", "update", "delete"].includes(action))
    return "invalid";
  if (action === "add") {
    if (before != null) return "invalid";
  } else {
    if (!before || !validTask(before) || before.id !== task.id) return "invalid";
    if (action === "delete" && !sameTask(before, task)) return "invalid";
  }
  const saved = await request<boolean>("rpc/change_admin_task", "POST", {
    previous: before ?? null,
    replacement: action === "delete" ? null : task,
  });
  return saved ? "saved" : "conflict";
}
