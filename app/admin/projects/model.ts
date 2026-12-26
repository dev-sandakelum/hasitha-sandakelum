import {z} from "zod";

export const catalog=z.array(z.object({
  id:z.uuid(),
  name:z.string().trim().min(1).max(100),
  stack:z.string().trim().max(180),
  description:z.string().trim().min(1).max(500),
  details:z.string().trim().max(4000),
  url:z.union([z.literal(""),z.url({protocol:/^https?$/})]),
  cover:z.union([z.literal(""),z.uuid(),z.enum(["chasse-window.png","nexera.jpg"])]),
  visible:z.boolean(),
})).max(100).refine(rows=>new Set(rows.map(p=>p.id)).size===rows.length);
export type Project=z.infer<typeof catalog>[number];
export const coverSrc=(cover:string)=>cover.includes(".")?"/portfolio/assets/"+cover:"/admin/projects/image?id="+cover;
export const studio="00000000-0000-4000-8000-000000000001";
export const nexera="00000000-0000-4000-8000-000000000002";
