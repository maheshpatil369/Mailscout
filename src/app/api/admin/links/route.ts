import { z } from "zod";
import { route, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { randomToken } from "@/lib/crypto";
import { ApiError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  await requireAdmin();
  const links = await db.trackingLink.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { clicks: true } } } });
  const since = new Date(Date.now() - 7 * 86400_000);
  const recent = await db.click.groupBy({ by: ["linkId"], where: { createdAt: { gte: since } }, _count: { _all: true } });
  return {
    baseUrl: env.APP_URL,
    links: links.map((l) => ({ ...l, clicks: l._count.clicks, clicks7d: recent.find((r) => r.linkId === l.id)?._count._all ?? 0 })),
  };
});

const schema = z.object({
  label: z.string().trim().min(1, "Add a label.").max(100),
  targetUrl: z.string().trim().url("Enter a full URL starting with https://").refine((u) => /^https?:\/\//i.test(u), "Only http(s) URLs are allowed."),
  slug: z.string().trim().regex(/^[a-zA-Z0-9_-]{3,40}$/, "Slug: 3-40 letters, numbers, - or _").optional().or(z.literal("")),
});

export const POST = route(async (req) => {
  await requireAdmin();
  const b = await parseBody(req, schema);
  const id = b.slug || randomToken(5).replace(/[^a-zA-Z0-9]/g, "").slice(0, 7);
  if (await db.trackingLink.findUnique({ where: { id } })) throw new ApiError(409, "That slug is already in use.");
  return { link: await db.trackingLink.create({ data: { id, label: b.label, targetUrl: b.targetUrl } }) };
});
