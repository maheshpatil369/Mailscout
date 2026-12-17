import { route, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { plans } from "@/config/site";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { ApiError } from "@/lib/errors";
import { addCredits } from "@/lib/usage";
import { upgradeSchema } from "@/lib/validators";

/** DEMO subscription upgrade. TODO(razorpay): use Razorpay Subscriptions API + webhook (subscription.charged) to renew & grant credits. */
export const POST = route(async (req) => {
  if (env.PAYMENT_MODE !== "demo") throw new ApiError(501, "Subscriptions are being set up.", "payments_unavailable");
  const user = await requireUser();
  const { plan } = await parseBody(req, upgradeSchema);
  const def = plans.find((p) => p.id === plan)!;
  const renews = new Date(Date.now() + 30 * 86400_000);
  const payment = await db.payment.create({
    data: { userId: user.id, kind: "subscription", packId: `plan_${plan}`, plan, credits: def.monthlyCredits, amountPaise: def.pricePaise, mode: "demo" },
  });
  await db.user.update({ where: { id: user.id }, data: { plan, planRenewsAt: renews } });
  const u = await addCredits(user.id, def.monthlyCredits, "subscription", payment.id);
  return { paymentId: payment.id, plan, credits: u.credits, renewsAt: renews };
});

export const DELETE = route(async () => {
  const user = await requireUser();
  await db.user.update({ where: { id: user.id }, data: { plan: user.credits > 0 ? "PAYG" : "FREE", planRenewsAt: null } });
  return { ok: true };
});
