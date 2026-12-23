import { validate, type Task } from "../tasks";

export type Change = {
  action: "add" | "update" | "delete";
  task: Task;
  before?: Task;
};
export const historyLimit = 32;
export type Message = { role: "user" | "assistant"; text: string; context?: string };
export type Reply = { message: string; changes: Change[]; matches: Task[]; transcript?: string };
export const fields = ["title", "date", "start", "end", "category", "notes", "status"] as const;

export function validDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validTask(task: Task) {
  return task && typeof task.id === "string" &&
    /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(task.id) &&
    fields.every(k => typeof task[k] === "string") &&
    Object.keys(task).length === fields.length + 1 &&
    (task.status === "Pending" || task.status === "Completed") &&
    (!task.date || validDay(task.date)) &&
    [task.start,task.end].every(time => !time || /^([01]\d|2[0-3]):[0-5]\d$/.test(time)) &&
    !validate(task);
}

export function sameTask(a: Task,b: Task) {
  return a.id === b.id && fields.every(k => a[k] === b[k]);
}
