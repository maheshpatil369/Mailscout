import { route } from "@/lib/api";
import { getCurrentUser, requirePro, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { findEmail } from "@/lib/email/engine";
import { Errors } from "@/lib/errors";
import { rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BATCH = 4;
const locks = new Set<string>();

/**
 * Processes the next batch of rows. The client calls this in a loop and shows progress.
 * Jobs are persisted, so the user can leave and come back: reopening the job resumes the loop.
 * TODO: move to a background worker (Railway worker service) for unattended processing.
 */
export const POST = route<{ id: string }>(async (_req, { params }) => {
  const user = await requireUser();
  requirePro(user);
  rateLimit(`bulk:process:${user.id}`, 40, 60_000);
  const job = await db.bulkJob.findFirst({ where: { id: params.id, userId: user.id } });
  if (!job) throw Errors.notFound("Job not found.");
  if (["COMPLETED", "CANCELLED", "FAILED"].includes(job.status)) return { job, done: true };
  if (locks.has(job.id)) return { job, done: false, busy: true };
  locks.add(job.id);
  try {
    const rows = await db.bulkRow.findMany({ where: { jobId: job.id, done: false }, orderBy: { idx: "asc" }, take: BATCH });
    if (!rows.length) {
      const j = await db.bulkJob.update({ where: { id: job.id }, data: { status: "COMPLETED" } });
      return { job: j, done: true };
    }
    await db.bulkJob.update({ where: { id: job.id }, data: { status: "RUNNING", error: null } });

    let found = 0;
    let charged = 0;
    for (const row of rows) {
      const me = await getCurrentUser();
      if (!me || me.credits < 1) {
        const j = await db.bulkJob.update({ where: { id: job.id }, data: { status: "PAUSED", error: "Out of credits. Buy credits to resume." } });
        return { job: j, done: false, paused: true };
      }
      let status: "VERIFIED" | "LIKELY" | "UNVERIFIED" | "NOT_FOUND" | "ERROR" = "ERROR";
      let email: string | null = null;
      let confidence = 0;
      try {
        const r = await findEmail(row.firstName, row.lastName, row.domain);
        status = r.status;
        email = r.email;
        confidence = r.confidence;
      } catch {
        status = "ERROR";
      }
      const chargeable = status === "VERIFIED" || status === "LIKELY";
      if (chargeable) {
        const ok = await db.user.updateMany({ where: { id: user.id, credits: { gte: 1 } }, data: { credits: { decrement: 1 } } });
        if (ok.count !== 1) {
          const j = await db.bulkJob.update({ where: { id: job.id }, data: { status: "PAUSED", error: "Out of credits. Buy credits to resume." } });
          return { job: j, done: false, paused: true };
        }
        const bal = await db.user.findUnique({ where: { id: user.id }, select: { credits: true } });
        await db.creditLedger.create({ data: { userId: user.id, delta: -1, reason: "bulk", refId: job.id, balance: bal?.credits ?? 0 } });
        charged++;
        found++;
      }
      await db.bulkRow.update({ where: { id: row.id }, data: { done: true, status, email: chargeable || status === "UNVERIFIED" ? email : null, confidence } });
      await db.searchLog.create({ data: { userId: user.id, ip: "bulk", inputType: "bulk", firstName: row.firstName, lastName: row.lastName, domain: row.domain.slice(0, 253), status, confidence, charged: chargeable, chargeType: chargeable ? "credit" : null } });
    }
    const remaining = await db.bulkRow.count({ where: { jobId: job.id, done: false } });
    const j = await db.bulkJob.update({
      where: { id: job.id },
      data: { processed: { increment: rows.length }, found: { increment: found }, charged: { increment: charged }, status: remaining ? "RUNNING" : "COMPLETED" },
    });
    return { job: j, done: remaining === 0 };
  } finally {
    locks.delete(job.id);
  }
});
