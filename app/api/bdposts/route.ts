import type { NextRequest } from "next/server";
import { authorized } from "@/app/admin/owner";
import type { BDPost } from "@/app/admin/bd4/model";
import { request } from "@/app/feedback/store";
import { isPostKey, postImage } from "@/lib/r2";

export async function POST(req: NextRequest) {
  if (!authorized(req)) return new Response(null, { status: 401 });
  const { date, time, img } = (await req.json().catch(() => null)) ?? {};
  if (
    typeof date !== "string" ||
    !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date ||
    typeof time !== "string" ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
    !isPostKey(img)
  )
    return Response.json(
      { error: "Invalid date, time or image key." },
      { status: 400 },
    );
  try {
    await postImage(img, "check");
    const added = await request<boolean>("rpc/append_bdpost", "POST", {
      p_date: date,
      p_time: time,
      p_img: img,
    });
    return Response.json({ added });
  } catch {
    return Response.json(
      { error: "Couldn’t verify or save the post. Retry to confirm." },
      { status: 502 },
    );
  }
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) return new Response(null, { status: 401 });
  try {
    const records: BDPost[] = [];
    let before = "";
    while (true) {
      const rows = await request<BDPost[]>(
        "bdposts?select=date,posts&order=date.desc&limit=250" + before,
      );
      records.push(...rows);
      if (rows.length < 250) break;
      before = "&date=lt." + rows[rows.length - 1].date;
    }
    const data = await Promise.all(
      records.map(async ({ date, posts }) => ({
        date,
        posts: await Promise.all(
          posts
            .reverse()
            .sort((a, b) => b.time.localeCompare(a.time))
            .map(async (post) => ({
              ...post,
              url: await postImage(post.img, "sign"),
            })),
        ),
      })),
    );
    return Response.json(data, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return Response.json({ error: "Couldn’t load posts." }, { status: 502 });
  }
}
