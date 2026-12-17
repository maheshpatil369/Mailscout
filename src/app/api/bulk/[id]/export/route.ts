import { route } from "@/lib/api";
import { requirePro, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Errors } from "@/lib/errors";
import { fileResponse } from "@/lib/export";

export const GET = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser();
  requirePro(user);
  const job = await db.bulkJob.findFirst({ where: { id: params.id, userId: user.id } });
  if (!job) throw Errors.notFound("Job not found.");
  const rows = await db.bulkRow.findMany({ where: { jobId: job.id }, orderBy: { idx: "asc" } });
  return fileResponse(
    rows.map((r) => ({ first_name: r.firstName, last_name: r.lastName, company: r.domain, email: r.email ?? "", status: r.status ?? "PENDING", confidence: r.confidence })),
    ["first_name", "last_name", "company", "email", "status", "confidence"],
    job.fileName.replace(/\.csv$/i, "") + "_results",
    req.nextUrl.searchParams.get("format") ?? "csv",
  );
});
