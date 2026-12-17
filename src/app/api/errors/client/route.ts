import { z } from "zod";
import { route, parseBody } from "@/lib/api";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/ratelimit";
import { getCurrentUser } from "@/lib/auth";

const schema = z.object({ message: z.string().max(1000), stack: z.string().max(5000).optional(), path: z.string().max(300) });

/** Logs client-side render errors from error boundaries. */
export const POST = route(async (req, { ip }) => {
  rateLimit(`clienterr:${ip}`, 20, 60_000);
  const b = await parseBody(req, schema);
  const u = await getCurrentUser();
  await db.errorLog.create({ data: { route: `CLIENT ${b.path}`, message: b.message, stack: b.stack, status: 0, ip, userId: u?.id } });
  return { ok: true };
});
