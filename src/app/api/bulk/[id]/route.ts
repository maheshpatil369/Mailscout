import { route } from "@/lib/api";
import { requirePro, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Errors } from "@/lib/errors";

export const dynamic = "force-dynamic";

export const GET = route<{ id: string }>(async (_req, { params }) => {
  const user = await requireUser();
  requirePro(user);
  const job = await db.bulkJob.findFirst({ where: { id: params.id, userId: user.id } });
  if (!job) throw Errors.notFound("Job not found.");
  const rows = await db.bulkRow.findMany({ where: { jobId: job.id, done: true }, orderBy: { idx: "asc" }, take: 500 });
  return { job, rows };
});

/** Cancel (if running) or delete the job and its results. */
export const DELETE = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser();
  const job = await db.bulkJob.findFirst({ where: { id: params.id, userId: user.id } });
  if (!job) throw Errors.notFound("Job not found.");
  if (req.nextUrl.searchParams.get("mode") === "cancel") {
    await db.bulkJob.update({ where: { id: job.id }, data: { status: "CANCELLED" } });
  } else {
    await db.bulkJob.delete({ where: { id: job.id } });
  }
  return { ok: true };
});
