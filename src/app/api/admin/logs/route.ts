import { z } from "zod";
import { route, parseQuery } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const q = z.object({
  type: z.enum(["searches", "logins", "payments", "clicks", "contact", "removal"]).default("searches"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(100).default(25),
  q: z.string().trim().max(100).optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

export const GET = route(async (req) => {
  await requireAdmin();
  const { type, page, pageSize, q: s, from, to } = parseQuery(req, q);
  const createdAt = { ...(from ? { gte: new Date(from) } : {}), ...(to ? { lte: new Date(to + "T23:59:59") } : {}) };
  const skip = (page - 1) * pageSize;
  const ci = (v: string) => ({ contains: v, mode: "insensitive" as const });

  switch (type) {
    case "searches": {
      const where = { createdAt, ...(s ? { OR: [{ ip: { contains: s } }, { domain: ci(s) }, { firstName: ci(s) }, { lastName: ci(s) }, { user: { email: ci(s) } }] } : {}) };
      const [total, rows] = await Promise.all([db.searchLog.count({ where }), db.searchLog.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: pageSize, include: { user: { select: { email: true } } } })]);
      return { total, rows };
    }
    case "logins": {
      const where = { createdAt, ...(s ? { OR: [{ email: ci(s) }, { ip: { contains: s } }] } : {}) };
      const [total, rows] = await Promise.all([db.loginEvent.count({ where }), db.loginEvent.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: pageSize })]);
      return { total, rows };
    }
    case "payments": {
      const where = { createdAt, ...(s ? { user: { email: ci(s) } } : {}) };
      const [total, rows] = await Promise.all([db.payment.count({ where }), db.payment.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: pageSize, include: { user: { select: { email: true } } } })]);
      return { total, rows };
    }
    case "clicks": {
      const where = { createdAt, ...(s ? { OR: [{ ip: { contains: s } }, { linkId: { contains: s } }, { referrer: ci(s) }] } : {}) };
      const [total, rows] = await Promise.all([db.click.count({ where }), db.click.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: pageSize, include: { link: { select: { label: true } } } })]);
      return { total, rows };
    }
    case "contact": {
      const where = { createdAt, ...(s ? { OR: [{ email: ci(s) }, { subject: ci(s) }] } : {}) };
      const [total, rows] = await Promise.all([db.contactMessage.count({ where }), db.contactMessage.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: pageSize })]);
      return { total, rows };
    }
    case "removal": {
      const where = { createdAt, ...(s ? { OR: [{ email: ci(s) }, { fullName: ci(s) }] } : {}) };
      const [total, rows] = await Promise.all([db.dataRemovalRequest.count({ where }), db.dataRemovalRequest.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: pageSize })]);
      return { total, rows };
    }
  }
});
