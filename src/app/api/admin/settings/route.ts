import { z } from "zod";
import { route, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { getSettings, updateSettings } from "@/lib/settings";
import { site } from "@/config/site";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  await requireAdmin();
  return { settings: await getSettings(), env: { paymentMode: env.PAYMENT_MODE, smtpEnabled: env.SMTP_VERIFY_ENABLED, proxyHops: env.TRUSTED_PROXY_HOPS } };
});

export const PATCH = route(async (req) => {
  await requireAdmin();
  const b = await parseBody(
    req,
    z.object({
      freeTriesDefault: z.number().int().min(0).max(site.freeTriesMax).optional(),
      searchesEnabled: z.boolean().optional(),
      maintenanceMessage: z.string().max(300).optional(),
    }),
  );
  return { settings: await updateSettings(b) };
});

/** Purge data older than the retention period (also run by `npm run cleanup` cron, see README). */
export const POST = route(async () => {
  await requireAdmin();
  const { purgeExpired } = await import("@/lib/retention");
  return await purgeExpired();
});
