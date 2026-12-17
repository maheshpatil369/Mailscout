import "server-only";
import { db } from "./db";
import { site } from "@/config/site";

/** Deletes logs past the retention window disclosed in the Privacy Policy. */
export async function purgeExpired() {
  const cutoff = new Date(Date.now() - site.logRetentionDays * 86400_000);
  const [searches, clicks, logins, visitors, ips, jobs, sessions] = await Promise.all([
    db.searchLog.deleteMany({ where: { createdAt: { lt: cutoff } } }),
    db.click.deleteMany({ where: { createdAt: { lt: cutoff } } }),
    db.loginEvent.deleteMany({ where: { createdAt: { lt: cutoff } } }),
    db.visitor.deleteMany({ where: { userId: null, OR: [{ lastSearchAt: { lt: cutoff } }, { lastSearchAt: null, createdAt: { lt: cutoff } }] } }),
    db.ipUsage.deleteMany({ where: { blocked: false, limitOverride: null, OR: [{ lastSearchAt: { lt: cutoff } }, { lastSearchAt: null, firstSeenAt: { lt: cutoff } }] } }),
    db.bulkJob.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
    db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
  ]);
  return { searches: searches.count, clicks: clicks.count, logins: logins.count, visitors: visitors.count, ips: ips.count, bulkJobs: jobs.count, sessions: sessions.count };
}
