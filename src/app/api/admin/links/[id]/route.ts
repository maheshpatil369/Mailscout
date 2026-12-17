import { route } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dailySeries } from "@/lib/admin";
import { Errors } from "@/lib/errors";

export const dynamic = "force-dynamic";

export const GET = route<{ id: string }>(async (_req, { params }) => {
  await requireAdmin();
  const link = await db.trackingLink.findUnique({ where: { id: params.id } });
  if (!link) throw Errors.notFound();
  const since = new Date(Date.now() - 30 * 86400_000);
  const clicks = await db.click.findMany({ where: { linkId: link.id, createdAt: { gte: since } }, select: { createdAt: true, referrer: true, ip: true } });
  const refs = clicks.reduce<Record<string, number>>((a, c) => {
    let host = "Direct";
    try {
      if (c.referrer) host = new URL(c.referrer).hostname;
    } catch {
      /* keep */
    }
    a[host] = (a[host] ?? 0) + 1;
    return a;
  }, {});
  return {
    link,
    total: await db.click.count({ where: { linkId: link.id } }),
    uniqueIps30d: new Set(clicks.map((c) => c.ip)).size,
    series: dailySeries(clicks, 30, { clicks: () => true }),
    referrers: Object.entries(refs).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([host, n]) => ({ host, n })),
  };
});

export const DELETE = route<{ id: string }>(async (_req, { params }) => {
  await requireAdmin();
  await db.trackingLink.delete({ where: { id: params.id } });
  return { ok: true };
});
