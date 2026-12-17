import { route } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  await requireAdmin();
  const status = req.nextUrl.searchParams.get("status");
  const where = status && status !== "all" ? { status: status as never } : {};
  const [rows, counts] = await Promise.all([
    db.bulkJob.findMany({ where, orderBy: { createdAt: "desc" }, take: 100, select: { id: true, fileName: true, status: true, total: true, processed: true, found: true, charged: true, createdAt: true, updatedAt: true, error: true, user: { select: { email: true } } } }),
    db.bulkJob.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  return { rows, counts: Object.fromEntries(counts.map((c) => [c.status, c._count._all])) };
});
