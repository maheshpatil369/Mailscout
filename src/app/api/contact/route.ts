import { route, parseBody } from "@/lib/api";
import { db } from "@/lib/db";
import { limits, rateLimit } from "@/lib/ratelimit";
import { contactSchema } from "@/lib/validators";

export const POST = route(async (req, { ip }) => {
  rateLimit(`contact:${ip}`, limits.formPerIpHour, 3600_000);
  const { website, ...b } = await parseBody(req, contactSchema);
  if (!website) await db.contactMessage.create({ data: { ...b, ip } });
  return { ok: true };
});
