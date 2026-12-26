import { NextRequest, NextResponse } from "next/server";
import { authorized } from "../owner";
import { request } from "../../feedback/store";
import { maxBytes } from "../../blogs/images";
import { decodeUpload } from "../imageObject";
import type { Task } from "../tasks";
import { sameTask, validDay, validTask, type Change } from "./model";
import { plan, conversation, hasProvider } from "./planner";

const reply = (value: object, status = 200) =>
  NextResponse.json(value, { status, headers: { "Cache-Control": "no-store" } });
const fail = (error: string, status = 400) => reply({ error }, status);

// Manual and automatic approvals use the same validation. The model has no write tools.
async function apply(change: Change) {
  const { task, action, before } = change;
  if (!validTask(task) || !["add","update","delete"].includes(action))
    return fail("Check the task details.");
  const path = "admin_tasks?id=eq." + task.id;
  const [current] = await request<Task[]>(path);
  // Reconcile retries after a response was lost.
  if (action === "delete" ? !current : current && sameTask(current, task))
    return reply({ saved: true });
  const stale = () => fail("This task changed. Dismiss this suggestion and ask again.", 409);
  if (action === "add") {
    if (current || before) return stale();
    await request("admin_tasks", "POST", task);
  } else {
    if (!current || !before || !validTask(before) || !sameTask(current, before)) return stale();
    if (action === "delete" && !sameTask(current, task)) return stale();
    const match = Object.entries(current).map(([key,value]) =>
      key + "=eq." + encodeURIComponent(value)).join("&");
    const changed = await request<Task[]>("admin_tasks?" + match,
      action === "delete" ? "DELETE" : "PATCH", action === "delete" ? undefined : task);
    if (!changed.length) return stale();
  }
  return reply({ saved: true });
}

let recent: number[] = [];
export async function POST(req: NextRequest) {
  if (!authorized(req)) return fail("Sign in again to use the assistant.", 401);
  if (Number(req.headers.get("content-length")) > maxBytes + 64000)
    return fail("Use an image up to 4 MB.", 413);
  const type=req.headers.get("content-type") || "";
  if (type.startsWith("application/json")) {
    const change = await req.json().catch(()=>null);
    if (!change?.task) return fail("Missing task details.");
    try { return await apply(change); }
    catch { return fail("Could not confirm the save. Retry this change.", 503); }
  }
  if (!type.startsWith("multipart/form-data")) return fail("Invalid request.");
  const data = await req.formData().catch(()=>null);
  const text = data?.get("text");
  const day = data?.get("day");
  const file = data?.get("image");
  if (typeof text !== "string" || text.length > 2000 || (!text.trim() && !file) ||
      typeof day !== "string" || !validDay(day)) return fail("Enter a request or select an image.");
  let history;
  try { history = conversation.parse(JSON.parse(String(data?.get("history") || "[]"))); }
  catch { return fail("Invalid conversation. Start a new chat."); }
  const now = Date.now();
  recent = recent.filter(time=>time>now-60000);
  if (recent.length >= 15) {
    const response=fail("Please wait a minute before asking again.",429);
    response.headers.set("Retry-After",String(Math.ceil((recent[0]+60000-now)/1000)));
    return response;
  }
  recent.push(now);
  let image;
  if (file !== null && file !== undefined) {
    if (!(file instanceof File) || file.size > maxBytes || !/^image\/(png|jpeg|webp)$/.test(file.type))
      return fail("Choose a JPEG, PNG or WebP up to 4 MB.");
    const bytes = await decodeUpload(file);
    if (bytes instanceof Response) return bytes;
    if (!hasProvider()) return fail("Image analysis needs a Groq API key. Your image is ready to retry.",503);
    image = bytes;
  }
  let tasks;
  try { tasks = await request<Task[]>("admin_tasks?select=*&order=id"); }
  catch { return fail("Unable to load your to-dos. Please retry.",503); }
  try {
    return reply(await plan({text,day,image,history,tasks,signal:req.signal}));
  } catch {
    return fail("The assistant could not finish this request. Try again or rephrase it.",502);
  }
}
