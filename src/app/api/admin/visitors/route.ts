import { z } from "zod";
import { Prisma } from "@prisma/client";
import { route, parseQuery } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const q = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(100).default(25),
  q: z.string().trim().max(100).optional(),
  filter: z.enum(["all", "blocked", "exhausted", "override"]).default("all"),
});

/** One row per IP, with the usernames of accounts seen on that IP. */
export const GET = route(async (req) => {
  await requireAdmin();
  const { page, pageSize, q: search, filter } = parseQuery(req, q);
  const settings = await getSettings();
  const where: Prisma.IpUsageWhereInput = {};
  if (search) {
    const userIps = await db.visitor.findMany({ where: { user: { OR: [{ email: { contains: search, mode: "insensitive" } }, { name: { contains: search, mode: "insensitive" } }] } }, select: { lastIp: true }, take: 200 });
    where.OR = [{ ip: { contains: search } }, { ip: { in: userIps.map((v) => v.lastIp!).filter(Boolean) } }];
  }
  if (filter === "blocked") where.blocked = true;
  if (filter === "override") where.limitOverride = { not: null };
  if (filter === "exhausted") where.freeUsed = { gte: settings.freeTriesDefault };
  const [total, rows] = await Promise.all([
    db.ipUsage.count({ where }),
    db.ipUsage.findMany({ where, orderBy: [{ lastSearchAt: { sort: "desc", nulls: "last" } }], skip: (page - 1) * pageSize, take: pageSize }),
  ]);
  const ips = rows.map((r) => r.ip);
  const [visitors, counts] = await Promise.all([
    db.visitor.findMany({ where: { lastIp: { in: ips }, userId: { not: null } }, select: { lastIp: true, user: { select: { id: true, email: true, name: true } } } }),
    db.searchLog.groupBy({ by: ["ip"], where: { ip: { in: ips } }, _count: { _all: true } }),
  ]);
  return {
    total,
    page,
    pageSize,
    defaultLimit: settings.freeTriesDefault,
    rows: rows.map((r) => ({
      ...r,
      limit: r.limitOverride ?? settings.freeTriesDefault,
      searches: counts.find((c) => c.ip === r.ip)?._count._all ?? 0,
      users: Array.from(new Map(visitors.filter((v) => v.lastIp === r.ip && v.user).map((v) => [v.user!.id, v.user!])).values()),
    })),
  };
});
