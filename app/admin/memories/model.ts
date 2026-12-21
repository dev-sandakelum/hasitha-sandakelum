export type Photo = { id: string; caption: string };
export type Memory = Photo & {
  visibility: "normal" | "hidden" | "deleting";
  published_at: string | null;
  featured_at: string | null;
};
export const updates = [
  "publish",
  "unpublish",
  "save",
  "feature",
  "hide",
  "unhide",
] as const;
export type Update = (typeof updates)[number];
export const captionLimit = 240;
export const endpoint = "/admin/memories";
export const photoUrl = (id: string, thumbnail = false) =>
  endpoint + "?id=" + id + (thumbnail ? "&thumb=1" : "");
