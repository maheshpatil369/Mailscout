import { z } from "zod";
import { route, parseBody } from "@/lib/api";
import { requirePro, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Errors } from "@/lib/errors";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const user = await requireUser();
  requirePro(user);
  const lists = await db.savedList.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" }, include: { _count: { select: { items: true } } } });
  return { lists: lists.map((l) => ({ id: l.id, name: l.name, count: l._count.items, updatedAt: l.updatedAt })) };
});

export const POST = route(async (req) => {
  const user = await requireUser();
  requirePro(user);
  const { name } = await parseBody(req, z.object({ name: z.string().trim().min(1, "Name your list.").max(80) }));
  if ((await db.savedList.count({ where: { userId: user.id } })) >= 100) throw Errors.badRequest("List limit reached (100).");
  return { list: await db.savedList.create({ data: { userId: user.id, name } }) };
});
