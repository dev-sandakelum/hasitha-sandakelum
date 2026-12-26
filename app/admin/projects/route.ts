import type { NextRequest } from "next/server";
import { authorized } from "../owner";
import { projects } from "./store";
import { projectDocument, roles, validAssignments } from "./model";
import { loadAccounts } from "../accounts/store";
import { z } from "zod";

async function options() {
  const { groups, accounts } = await loadAccounts();
  return accounts.flatMap((a) => {
    const group = groups.find((g) => g.id === a.group);
    const role = roles.find(
      (r) => r.provider.toLowerCase() === group?.name.toLowerCase(),
    );
    return role
      ? [
          {
            id: a.id,
            provider: role.provider,
            name: a.label ? a.label + " · " + a.handle : a.handle,
            archived: a.archived,
          },
        ]
      : [];
  });
}

export async function POST(req: NextRequest) {
  if (!authorized(req))
    return Response.json({ error: "Sign in again." }, { status: 401 });
  const input = z
    .union([
      z.object({ load: z.literal(true) }),
      z.object({ accounts: z.literal(true) }),
      z.object({
        document: projectDocument,
        version: z.string().regex(/^(?:"[a-f0-9-]+")?$/i),
      }),
    ])
    .safeParse(await req.json().catch(() => null));
  if (!input.success)
    return Response.json(
      { error: "Check your project fields and link." },
      { status: 400 },
    );
  try {
    if ("accounts" in input.data)
      return Response.json(
        { accounts: await options() },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    if ("document" in input.data) {
      const links = input.data.document.links;
      if (links.some((l) => l.githubId || l.vercelId)) {
        const current = await projects();
        if (current.version !== input.data.version)
          return Response.json(
            { error: "Projects changed elsewhere." },
            { status: 409 },
          );
        if (
          !validAssignments(links, current.links, []) &&
          !validAssignments(links, current.links, await options())
        )
          return Response.json(
            { error: "Select an active account from the matching provider." },
            { status: 400 },
          );
      }
    }
    return Response.json(
      await projects(
        "load" in input.data
          ? undefined
          : { ...input.data.document, version: input.data.version },
      ),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    const conflict =
      error instanceof Error && error.name === "PreconditionFailed";
    return Response.json(
      {
        error: conflict
          ? "Projects changed elsewhere. Reload before saving."
          : "Project storage unavailable. Please retry.",
      },
      { status: conflict ? 409 : 503 },
    );
  }
}
