import { route, parseBody } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { findEmail } from "@/lib/email/engine";
import { limits, rateLimit } from "@/lib/ratelimit";
import { getUsageState, getVisitor, recordCreditUse, refundUnit, reserveUnit } from "@/lib/usage";
import { searchSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const POST = route(async (req, { ip }) => {
  rateLimit(`search:ip:${ip}`, limits.searchPerIpMinute, 60_000);
  const user = await getCurrentUser();
  if (user) rateLimit(`search:user:${user.id}`, limits.searchPerUserMinute, 60_000);

  const input = await parseBody(req, searchSchema);
  const ua = req.headers.get("user-agent");
  const visitor = (await getVisitor(ip, ua))!;

  const reservation = await reserveUnit(ip, visitor.id, user);
  const started = Date.now();
  let result;
  try {
    result = await findEmail(input.firstName, input.lastName, input.company);
  } catch (e) {
    await refundUnit(reservation);
    throw e;
  }
  const chargeable = result.status === "VERIFIED" || result.status === "LIKELY";
  if (!chargeable) await refundUnit(reservation);

  const log = await db.searchLog.create({
    data: {
      visitorId: visitor.id,
      userId: user?.id,
      ip,
      inputType: input.inputType,
      firstName: input.firstName.slice(0, 60),
      lastName: input.lastName.slice(0, 60),
      domain: result.domain.slice(0, 253),
      status: result.status,
      confidence: result.confidence,
      charged: chargeable,
      chargeType: chargeable ? reservation.type : null,
      durationMs: Date.now() - started,
    },
  });
  if (chargeable && reservation.type === "credit" && user) await recordCreditUse(user.id, "search", log.id);

  const usage = await getUsageState(ip, ua, user ? await getCurrentUser() : null);
  return {
    result: {
      status: result.status,
      email: result.email,
      confidence: result.confidence,
      domain: result.domain,
      catchAll: result.catchAll,
      reason: result.reason,
      alternatives: result.alternatives,
    },
    charged: chargeable ? reservation.type : null,
    usage: { freeLimit: usage.freeLimit, freeUsed: usage.freeUsed, freeLeft: usage.freeLeft, credits: usage.credits },
  };
});
