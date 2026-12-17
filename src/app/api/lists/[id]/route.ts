import { z } from "zod";
import { route, parseBody } from "@/lib/api";
import { requirePro, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Errors } from "@/lib/errors";

export const dynamic = "force-dynamic";

async function own(id: string) {
  const user = await requireUser();
  requirePro(user);
  const list = await db.savedList.findFirst({ where: { id, userId: user.id } });
  if (!list) throw Errors.notFound("List not found.");
  return { user, list };
}

export const GET = route<{ id: string }>(async (_r, { params }) => {
  const { list } = await own(params.id);
  const items = await db.listItem.findMany({ where: { listId: list.id }, orderBy: { createdAt: "desc" } });
  return { list, items };
});

export const PATCH = route<{ id: string }>(async (req, { params }) => {
  const { list } = await own(params.id);
  const { name } = await parseBody(req, z.object({ name: z.string().trim().min(1).max(80) }));
  return { list: await db.savedList.update({ where: { id: list.id }, data: { name } }) };
});

export const DELETE = route<{ id: string }>(async (_r, { params }) => {
  const { list } = await own(params.id);
  await db.savedList.delete({ where: { id: list.id } });
  return { ok: true };
});
