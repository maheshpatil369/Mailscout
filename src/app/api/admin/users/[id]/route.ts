import { z } from "zod";
import { route, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { Errors } from "@/lib/errors";
import { addCredits } from "@/lib/usage";

const schema = z.object({
  suspended: z.boolean().optional(),
  creditsDelta: z.number().int().min(-100000).max(100000).optional(),
  plan: z.enum(["FREE", "PAYG", "PRO", "BUSINESS"]).optional(),
  role: z.enum(["USER", "ADMIN"]).optional(),
});

export const PATCH = route<{ id: string }>(async (req, { params }) => {
  const admin = await requireAdmin();
  const b = await parseBody(req, schema);
  const user = await db.user.findUnique({ where: { id: params.id } });
  if (!user) throw Errors.notFound("User not found.");
  if (user.id === admin.id && (b.suspended || b.role === "USER")) throw Errors.badRequest("You can't suspend or demote yourself.");
  if (b.creditsDelta) {
    if (user.credits + b.creditsDelta < 0) throw Errors.badRequest("Credits can't go below zero.");
    await addCredits(user.id, b.creditsDelta, "admin", admin.id);
  }
  const updated = await db.user.update({
    where: { id: user.id },
    data: {
      suspended: b.suspended,
      plan: b.plan,
      role: b.role,
      planRenewsAt: b.plan === "PRO" ? new Date(Date.now() + 30 * 86400_000) : b.plan ? null : undefined,
    },
  });
  if (b.suspended) await db.session.deleteMany({ where: { userId: user.id } });
  return { user: { id: updated.id, credits: updated.credits, plan: updated.plan, suspended: updated.suspended, role: updated.role } };
});
