import "server-only";
import { cookies } from "next/headers";
import { db } from "./db";
import { secureCookies } from "./env";
import { sign, unsign } from "./crypto";
import { getSettings } from "./settings";
import { site } from "@/config/site";
import { ApiError } from "./errors";
import type { SafeUser } from "./auth";

export const VISITOR_COOKIE = "ms_vid";

/** Get or create the visitor bound to the signed browser cookie. */
export async function getVisitor(ip: string, userAgent: string | null, create = true) {
  const c = await cookies();
  const vid = unsign(c.get(VISITOR_COOKIE)?.value);
  if (vid) {
    const v = await db.visitor.findUnique({ where: { id: vid } });
    if (v) return v;
  }
  if (!create) return null;
  const v = await db.visitor.create({ data: { lastIp: ip, userAgent: userAgent?.slice(0, 300) } });
  c.set(VISITOR_COOKIE, sign(v.id), {
    httpOnly: true,
    secure: secureCookies(),
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * site.logRetentionDays,
  });
  return v;
}

const clamp = (n: number) => Math.max(0, Math.min(site.freeTriesMax, n));

export async function getFreeLimit(ip: string, user: SafeUser | null) {
  const [settings, ipRow] = await Promise.all([getSettings(), db.ipUsage.findUnique({ where: { ip } })]);
  const limit = clamp(user?.freeLimitOverride ?? ipRow?.limitOverride ?? settings.freeTriesDefault);
  return { limit, ipRow, settings };
}

export async function getUsageState(ip: string, userAgent: string | null, user: SafeUser | null) {
  const visitor = (await getVisitor(ip, userAgent))!;
  const { limit, ipRow } = await getFreeLimit(ip, user);
  const used = Math.max(ipRow?.freeUsed ?? 0, visitor.freeUsed);
  return {
    visitor,
    freeLimit: limit,
    freeUsed: Math.min(used, limit),
    freeLeft: Math.max(0, limit - used),
    blocked: !!ipRow?.blocked,
    credits: user?.credits ?? 0,
  };
}

export type Reservation = { type: "credit" | "free"; userId?: string; ip: string; visitorId: string };

/**
 * Atomically reserve one unit (credit or free try) BEFORE running the engine.
 * Refund afterwards if the result isn't chargeable. Avoids races from parallel requests.
 */
export async function reserveUnit(ip: string, visitorId: string, user: SafeUser | null): Promise<Reservation> {
  const { limit, ipRow, settings } = await getFreeLimit(ip, user);
  if (!settings.searchesEnabled) throw new ApiError(503, settings.maintenanceMessage || "Search is temporarily paused. Please try again soon.", "maintenance");
  if (ipRow?.blocked) throw new ApiError(403, "Access from your network has been restricted. Contact support if you think this is a mistake.", "ip_blocked");

  if (user) {
    const r = await db.user.updateMany({ where: { id: user.id, credits: { gte: 1 }, suspended: false }, data: { credits: { decrement: 1 } } });
    if (r.count === 1) return { type: "credit", userId: user.id, ip, visitorId };
  }

  await db.ipUsage.upsert({ where: { ip }, create: { ip }, update: {} });
  const visitor = await db.visitor.findUnique({ where: { id: visitorId } });
  if (!visitor || visitor.freeUsed >= limit) throw freeExhausted(!!user);
  const r = await db.ipUsage.updateMany({ where: { ip, freeUsed: { lt: limit }, blocked: false }, data: { freeUsed: { increment: 1 }, lastSearchAt: new Date() } });
  if (r.count !== 1) throw freeExhausted(!!user);
  await db.visitor.update({ where: { id: visitorId }, data: { freeUsed: { increment: 1 }, lastSearchAt: new Date(), lastIp: ip } });
  return { type: "free", ip, visitorId };
}

function freeExhausted(loggedIn: boolean) {
  return new ApiError(402, loggedIn ? "You're out of free tries and credits. Buy credits to keep searching." : "You've used all your free tries. Create an account and buy credits to continue.", "free_exhausted");
}

export async function refundUnit(r: Reservation) {
  if (r.type === "credit" && r.userId) {
    await db.user.update({ where: { id: r.userId }, data: { credits: { increment: 1 } } });
  } else {
    await db.ipUsage.updateMany({ where: { ip: r.ip, freeUsed: { gt: 0 } }, data: { freeUsed: { decrement: 1 } } });
    await db.visitor.updateMany({ where: { id: r.visitorId, freeUsed: { gt: 0 } }, data: { freeUsed: { decrement: 1 } } });
  }
}

export async function recordCreditUse(userId: string, reason: string, refId?: string, delta = -1) {
  const u = await db.user.findUnique({ where: { id: userId }, select: { credits: true } });
  await db.creditLedger.create({ data: { userId, delta, reason, refId, balance: u?.credits ?? 0 } });
}

/** After login/signup: attach this browser's anonymous searches to the account. */
export async function linkVisitorToUser(userId: string) {
  const c = await cookies();
  const vid = unsign(c.get(VISITOR_COOKIE)?.value);
  if (!vid) return;
  await db.visitor.updateMany({ where: { id: vid }, data: { userId } });
  await db.searchLog.updateMany({ where: { visitorId: vid, userId: null }, data: { userId } });
}

export async function addCredits(userId: string, amount: number, reason: string, refId?: string) {
  const u = await db.user.update({ where: { id: userId }, data: { credits: { increment: amount } } });
  await db.creditLedger.create({ data: { userId, delta: amount, reason, refId, balance: u.credits } });
  return u;
}
