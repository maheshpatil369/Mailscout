import { z } from "zod";
import { route, parseQuery } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  await requireAdmin();
  const { ip, userId } = parseQuery(req, z.object({ ip: z.string().max(64).optional(), userId: z.string().max(40).optional() }));
  if (!ip && !userId) return { rows: [] };
  const rows = await db.searchLog.findMany({
    where: ip ? { ip } : { userId },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: { select: { email: true } } },
  });
  return { rows };
});
