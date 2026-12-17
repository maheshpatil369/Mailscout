import { z } from "zod";
import { route, parseBody } from "@/lib/api";
import { requirePro, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { limits, rateLimit } from "@/lib/ratelimit";
import { site } from "@/config/site";
import { ApiError, Errors } from "@/lib/errors";

export const dynamic = "force-dynamic";

const schema = z.object({
  fileName: z.string().trim().min(1).max(120),
  rows: z
    .array(z.object({ firstName: z.string().trim().max(60), lastName: z.string().trim().max(60).default(""), company: z.string().trim().max(200) }))
    .min(1, "The file has no usable rows.")
    .max(site.bulkMaxRows, `Maximum ${site.bulkMaxRows} rows per file.`),
});

export const GET = route(async () => {
  const user = await requireUser();
  requirePro(user);
  const jobs = await db.bulkJob.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, fileName: true, status: true, total: true, processed: true, found: true, charged: true, createdAt: true, error: true } });
  return { jobs };
});

export const POST = route(async (req) => {
  const user = await requireUser();
  requirePro(user);
  rateLimit(`bulk:create:${user.id}`, limits.bulkCreatePerUserHour, 3600_000);
  const { fileName, rows } = await parseBody(req, schema);
  const valid = rows.filter((r) => r.firstName && r.company.length >= 2);
  if (!valid.length) throw Errors.badRequest("No rows have both a first name and a company/domain.");
  const active = await db.bulkJob.count({ where: { userId: user.id, status: { in: ["PENDING", "RUNNING"] } } });
  if (active >= 2) throw new ApiError(429, "You already have 2 jobs running. Wait for one to finish.");
  const job = await db.bulkJob.create({
    data: {
      userId: user.id,
      fileName,
      total: valid.length,
      expiresAt: new Date(Date.now() + site.bulkRetentionDays * 86400_000),
      rows: { create: valid.map((r, idx) => ({ idx, firstName: r.firstName, lastName: r.lastName, domain: r.company })) },
    },
  });
  return { job: { id: job.id, total: job.total, skipped: rows.length - valid.length } };
});
