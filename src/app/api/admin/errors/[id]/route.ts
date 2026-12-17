import { z } from "zod";
import { route, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const PATCH = route<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const { resolved } = await parseBody(req, z.object({ resolved: z.boolean() }));
  return { row: await db.errorLog.update({ where: { id: params.id }, data: { resolved } }) };
});
