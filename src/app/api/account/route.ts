import { z } from "zod";
import { route, parseBody } from "@/lib/api";
import { destroySession, publicUser, requireUser, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const user = await requireUser();
  const [payments, ledger, searches, searchCount] = await Promise.all([
    db.payment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.creditLedger.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 30 }),
    db.searchLog.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, firstName: true, lastName: true, domain: true, status: true, charged: true, chargeType: true, createdAt: true } }),
    db.searchLog.count({ where: { userId: user.id } }),
  ]);
  return { user: publicUser(user), payments, ledger, searches, searchCount };
});

const delSchema = z.object({ scope: z.enum(["history", "account"]), password: z.string().optional() });

/** Users can delete their own data at any time. */
export const DELETE = route(async (req) => {
  const user = await requireUser();
  const { scope, password } = await parseBody(req, delSchema);
  if (scope === "history") {
    await db.$transaction([
      db.searchLog.deleteMany({ where: { userId: user.id } }),
      db.savedList.deleteMany({ where: { userId: user.id } }),
      db.bulkJob.deleteMany({ where: { userId: user.id } }),
    ]);
    return { ok: true };
  }
  const full = await db.user.findUnique({ where: { id: user.id } });
  if (!full || !password || !(await verifyPassword(password, full.passwordHash))) throw new ApiError(400, "Please enter your current password to delete your account.", "bad_password");
  if (full.role === "ADMIN") throw new ApiError(400, "Admin accounts can't be self-deleted.");
  await db.searchLog.deleteMany({ where: { userId: user.id } });
  await destroySession();
  // Payments cascade-delete with the user. TODO: if you must retain invoices for tax law, anonymise instead.
  await db.user.delete({ where: { id: user.id } });
  return { ok: true };
});
