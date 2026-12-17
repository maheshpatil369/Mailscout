/** Daily retention cleanup. Railway: add a Cron service running `npm run cleanup` (e.g. "0 3 * * *"). */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const DAYS = 90;

async function main() {
  const cutoff = new Date(Date.now() - DAYS * 86400_000);
  const r = await Promise.all([
    db.searchLog.deleteMany({ where: { createdAt: { lt: cutoff } } }),
    db.click.deleteMany({ where: { createdAt: { lt: cutoff } } }),
    db.loginEvent.deleteMany({ where: { createdAt: { lt: cutoff } } }),
    db.errorLog.deleteMany({ where: { createdAt: { lt: cutoff }, resolved: true } }),
    db.visitor.deleteMany({ where: { userId: null, createdAt: { lt: cutoff }, OR: [{ lastSearchAt: null }, { lastSearchAt: { lt: cutoff } }] } }),
    db.ipUsage.deleteMany({ where: { blocked: false, limitOverride: null, firstSeenAt: { lt: cutoff }, OR: [{ lastSearchAt: null }, { lastSearchAt: { lt: cutoff } }] } }),
    db.bulkJob.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
    db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
  ]);
  console.log("Purged:", r.map((x) => x.count).join(", "));
}

main().finally(() => db.$disconnect());
