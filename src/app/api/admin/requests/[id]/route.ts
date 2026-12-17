import { z } from "zod";
import { route, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const PATCH = route<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const { status } = await parseBody(req, z.object({ status: z.enum(["open", "in_progress", "done", "rejected"]) }));
  return { row: await db.dataRemovalRequest.update({ where: { id: params.id }, data: { status, resolvedAt: status === "done" || status === "rejected" ? new Date() : null } }) };
});
