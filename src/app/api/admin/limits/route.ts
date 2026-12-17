import { z } from "zod";
import { route, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { site } from "@/config/site";

const schema = z.discriminatedUnion("target", [
  z.object({
    target: z.literal("ip"),
    ip: z.string().min(3).max(64),
    action: z.enum(["setLimit", "clearLimit", "resetUsage", "block", "unblock"]),
    limit: z.number().int().min(0).max(site.freeTriesMax).optional(),
    reason: z.string().max(200).optional(),
  }),
  z.object({
    target: z.literal("user"),
    userId: z.string().min(1),
    action: z.enum(["setLimit", "clearLimit", "resetUsage"]),
    limit: z.number().int().min(0).max(site.freeTriesMax).optional(),
  }),
]);

export const POST = route(async (req) => {
  await requireAdmin();
  const b = await parseBody(req, schema);
  if (b.target === "ip") {
    await db.ipUsage.upsert({ where: { ip: b.ip }, create: { ip: b.ip }, update: {} });
    const data =
      b.action === "setLimit" ? { limitOverride: b.limit ?? site.freeTriesDefault }
      : b.action === "clearLimit" ? { limitOverride: null }
      : b.action === "resetUsage" ? { freeUsed: 0 }
      : b.action === "block" ? { blocked: true, blockedReason: b.reason ?? null }
      : { blocked: false, blockedReason: null };
    if (b.action === "resetUsage") await db.visitor.updateMany({ where: { lastIp: b.ip }, data: { freeUsed: 0 } });
    return { row: await db.ipUsage.update({ where: { ip: b.ip }, data }) };
  }
  if (b.action === "resetUsage") {
    await db.visitor.updateMany({ where: { userId: b.userId }, data: { freeUsed: 0 } });
    const ips = await db.visitor.findMany({ where: { userId: b.userId }, select: { lastIp: true } });
    await db.ipUsage.updateMany({ where: { ip: { in: ips.map((i) => i.lastIp!).filter(Boolean) } }, data: { freeUsed: 0 } });
    return { ok: true };
  }
  await db.user.update({ where: { id: b.userId }, data: { freeLimitOverride: b.action === "setLimit" ? b.limit ?? site.freeTriesDefault : null } });
  return { ok: true };
});
