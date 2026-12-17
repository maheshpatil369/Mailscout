import { route, parseBody } from "@/lib/api";
import { db } from "@/lib/db";
import { limits, rateLimit } from "@/lib/ratelimit";
import { dataRemovalSchema } from "@/lib/validators";

export const POST = route(async (req, { ip }) => {
  rateLimit(`removal:${ip}`, limits.formPerIpHour, 3600_000);
  const { website, confirm: _c, ...b } = await parseBody(req, dataRemovalSchema);
  if (website) return { ok: true };
  const r = await db.dataRemovalRequest.create({ data: { ...b, email: b.email.toLowerCase(), ip } });
  return { ok: true, reference: r.id.slice(-8).toUpperCase() };
});
