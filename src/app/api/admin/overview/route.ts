import { route } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dailySeries } from "@/lib/admin";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  await requireAdmin();
  const days = Math.min(90, Math.max(7, Number(req.nextUrl.searchParams.get("days") || 30)));
  const since = new Date(Date.now() - days * 86400_000);
  const [total, freeCharged, paidCharged, uniqueIps, users, creditsUsed, revenue, errors, recentSearches, recentErrors, byPlanRaw, signups] = await Promise.all([
    db.searchLog.count(),
    db.searchLog.count({ where: { chargeType: "free" } }),
    db.searchLog.count({ where: { chargeType: "credit" } }),
    db.ipUsage.count(),
    db.user.count(),
    db.creditLedger.aggregate({ where: { delta: { lt: 0 } }, _sum: { delta: true } }),
    db.payment.aggregate({ where: { status: "paid" }, _sum: { amountPaise: true } }),
    db.errorLog.count({ where: { createdAt: { gte: since }, status: { gte: 500 } } }),
    db.searchLog.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true, chargeType: true, status: true } }),
    db.errorLog.count({ where: { createdAt: { gte: since } } }),
    db.user.groupBy({ by: ["plan"], _count: { _all: true }, _sum: { credits: true } }),
    db.user.count({ where: { createdAt: { gte: since } } }),
  ]);
  const searchesInRange = recentSearches.length;
  const statusCounts = recentSearches.reduce<Record<string, number>>((a, s) => ((a[s.status] = (a[s.status] ?? 0) + 1), a), {});
  // usage by plan: searches per plan in range
  const planSearches = await db.$queryRaw<{ plan: string; n: bigint }[]>`
    SELECT COALESCE(u."plan"::text, 'ANON') AS plan, COUNT(*)::bigint AS n
    FROM "SearchLog" s LEFT JOIN "User" u ON u.id = s."userId"
    WHERE s."createdAt" >= ${since}
    GROUP BY 1`;
  return {
    totals: {
      searches: total,
      freeUsed: freeCharged,
      paidUsed: paidCharged,
      uniqueIps,
      users,
      signups,
      creditsUsed: Math.abs(creditsUsed._sum.delta ?? 0),
      revenuePaise: revenue._sum.amountPaise ?? 0,
      errorRate: searchesInRange ? +((errors / searchesInRange) * 100).toFixed(2) : 0,
      errorsInRange: recentErrors,
    },
    statusCounts,
    series: dailySeries(recentSearches, days, {
      searches: () => true,
      free: (r) => r.chargeType === "free",
      paid: (r) => r.chargeType === "credit",
    }),
    byPlan: byPlanRaw.map((p) => ({
      plan: p.plan as string,
      users: p._count._all,
      credits: p._sum.credits ?? 0,
      searches: Number(planSearches.find((x) => x.plan === p.plan)?.n ?? 0),
    })).concat([{ plan: "ANON", users: 0, credits: 0, searches: Number(planSearches.find((x) => x.plan === "ANON")?.n ?? 0) }]),
  };
});
