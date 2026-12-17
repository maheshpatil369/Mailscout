import { z } from "zod";
import { route, parseQuery } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  await requireAdmin();
  const { page, pageSize, q, resolved, kind } = parseQuery(
    req,
    z.object({
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(5).max(100).default(25),
      q: z.string().trim().max(100).optional(),
      resolved: z.enum(["all", "open", "resolved"]).default("open"),
      kind: z.enum(["all", "server", "client"]).default("all"),
    }),
  );
  const where = {
    ...(resolved !== "all" ? { resolved: resolved === "resolved" } : {}),
    ...(kind === "server" ? { status: { gte: 500 } } : kind === "client" ? { status: { lt: 500 } } : {}),
    ...(q ? { OR: [{ route: { contains: q, mode: "insensitive" as const } }, { message: { contains: q, mode: "insensitive" as const } }, { ip: { contains: q } }] } : {}),
  };
  const [total, rows] = await Promise.all([db.errorLog.count({ where }), db.errorLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize })]);
  return { total, rows };
});
