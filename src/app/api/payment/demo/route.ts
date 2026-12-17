import { route, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { creditPacks } from "@/config/site";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { ApiError, Errors } from "@/lib/errors";
import { rateLimit } from "@/lib/ratelimit";
import { addCredits } from "@/lib/usage";
import { paymentSchema } from "@/lib/validators";

/**
 * DEMO payment: instantly marks a pack as paid and adds credits.
 * TODO(razorpay): replace with
 *   1) POST /api/payment/order  -> create Razorpay order (amount from creditPacks, server-side)
 *   2) Razorpay Checkout on client
 *   3) POST /api/payment/verify -> verify razorpay_signature with HMAC(order_id|payment_id, KEY_SECRET)
 *   4) Webhook /api/payment/webhook (payment.captured) as source of truth, idempotent on payment id
 */
export const POST = route(async (req) => {
  if (env.PAYMENT_MODE !== "demo") throw new ApiError(501, "Online payments are being set up. Please try again later.", "payments_unavailable");
  const user = await requireUser();
  rateLimit(`pay:${user.id}`, 10, 60_000);
  const { packId } = await parseBody(req, paymentSchema);
  const pack = creditPacks.find((p) => p.id === packId);
  if (!pack) throw Errors.badRequest("Unknown credit pack.");
  const payment = await db.payment.create({
    data: { userId: user.id, kind: "credits", packId: pack.id, credits: pack.credits, amountPaise: pack.pricePaise, mode: "demo", status: "paid" },
  });
  const u = await addCredits(user.id, pack.credits, "purchase", payment.id);
  if (u.plan === "FREE") await db.user.update({ where: { id: user.id }, data: { plan: "PAYG" } });
  return { paymentId: payment.id, credits: u.credits, added: pack.credits };
});
