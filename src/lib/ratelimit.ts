import "server-only";
import { Errors } from "./errors";

/**
 * Fixed-window in-memory limiter. Good for a single Railway instance.
 * TODO: switch to Redis (Railway Redis plugin) if you scale to multiple replicas.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 50_000) sweep(now);
    return;
  }
  b.count++;
  if (b.count > limit) throw Errors.rateLimited();
}

function sweep(now: number) {
  for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
}

export const limits = {
  searchPerIpMinute: 10,
  searchPerUserMinute: 30,
  authPerIpMinute: 10,
  formPerIpHour: 5,
  bulkCreatePerUserHour: 10,
  verifyPerUserMinute: 10,
};
