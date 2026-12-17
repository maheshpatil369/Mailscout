import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  const email = (process.env.ADMIN_EMAIL || "admin@example.com").toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 10) throw new Error("Set ADMIN_PASSWORD (min 10 chars) before seeding.");
  const passwordHash = await bcrypt.hash(password, 12);
  const u = await db.user.upsert({
    where: { email },
    create: { email, name: "Admin", passwordHash, role: "ADMIN", plan: "PRO", credits: 100 },
    update: { role: "ADMIN" },
  });
  await db.setting.upsert({ where: { key: "freeTriesDefault" }, create: { key: "freeTriesDefault", value: "3" }, update: {} });
  console.log(`Admin ready: ${u.email}`);
}

main().finally(() => db.$disconnect());
