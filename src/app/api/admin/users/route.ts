import { z } from "zod";
import { Prisma } from "@prisma/client";
import { route, parseQuery } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const q = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(100).default(25),
  q: z.string().trim().max(100).optional(),
  plan: z.enum(["FREE", "PAYG", "PRO", "BUSINESS", "all"]).default("all"),
  status: z.enum(["all", "active", "suspended"]).default("all"),
});

export const GET = route(async (req) => {
  await requireAdmin();
  const { page, pageSize, q: s, plan, status } = parseQuery(req, q);
  const where: Prisma.UserWhereInput = {};
  if (s) where.OR = [{ email: { contains: s, mode: "insensitive" } }, { name: { contains: s, mode: "insensitive" } }];
  if (plan !== "all") where.plan = plan;
  if (status !== "all") where.suspended = status === "suspended";
  const [total, rows] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: { id: true, email: true, name: true, role: true, plan: true, credits: true, suspended: true, freeLimitOverride: true, createdAt: true, planRenewsAt: true, _count: { select: { searches: true, payments: true } } },
    }),
  ]);
  return { total, page, pageSize, rows };
});
