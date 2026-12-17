import "server-only";
import { env } from "./env";

/**
 * Resolve the client IP behind N trusted proxies.
 * x-forwarded-for = "client, proxy1, proxy2". Each trusted proxy appends the address it
 * received the request from, so the real client is the entry N positions from the right.
 * Anything further left can be spoofed by the client and is ignored.
 */
export function getClientIp(headers: Headers): string {
  const hops = env.TRUSTED_PROXY_HOPS;
  const xff = headers.get("x-forwarded-for");
  if (xff && hops > 0) {
    const parts = xff.split(",").map((s) => s.trim()).filter(Boolean);
    const idx = Math.max(0, parts.length - hops);
    const ip = parts[idx];
    if (ip) return normalizeIp(ip);
  }
  const real = headers.get("x-real-ip");
  if (real && hops > 0) return normalizeIp(real.trim());
  return "0.0.0.0";
}

function normalizeIp(ip: string): string {
  // strip IPv6-mapped IPv4 prefix and port
  let v = ip.replace(/^::ffff:/i, "");
  if (/^\d+\.\d+\.\d+\.\d+:\d+$/.test(v)) v = v.split(":")[0];
  if (v.startsWith("[")) v = v.slice(1, v.indexOf("]"));
  return v.slice(0, 64);
}
