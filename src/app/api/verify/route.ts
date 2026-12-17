import { z } from "zod";
import { route, parseBody } from "@/lib/api";
import { requirePro, requireUser } from "@/lib/auth";
import { verifyEmailAddress } from "@/lib/email/engine";
import { limits, rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Re-verify up to 10 emails per call (client batches larger lists). Included with Pro. */
export const POST = route(async (req) => {
  const user = await requireUser();
  requirePro(user);
  rateLimit(`verify:${user.id}`, limits.verifyPerUserMinute, 60_000);
  const { emails } = await parseBody(req, z.object({ emails: z.array(z.string().trim().max(254)).min(1).max(10) }));
  const results = [];
  for (const e of emails) results.push(await verifyEmailAddress(e));
  return { results };
});
