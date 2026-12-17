import "server-only";
import { cookies, headers } from "next/headers";
import bcrypt from "bcryptjs";
import type { User } from "@prisma/client";
import { db } from "./db";
import { randomToken, sha256 } from "./crypto";
import { Errors } from "./errors";
import { getClientIp } from "./ip";
import { secureCookies } from "./env";

export const SESSION_COOKIE = "ms_session";
const SESSION_DAYS = 30;

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}
export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export async function createSession(userId: string) {
  const token = randomToken(32);
  const h = await headers();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await db.session.create({
    data: { id: sha256(token), userId, expiresAt, ip: getClientIp(h), userAgent: h.get("user-agent")?.slice(0, 300) },
  });
  const c = await cookies();
  c.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: secureCookies(),
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const c = await cookies();
  const token = c.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: sha256(token) } });
  c.delete(SESSION_COOKIE);
}

export type SafeUser = Omit<User, "passwordHash">;

export async function getCurrentUser(): Promise<SafeUser | null> {
  const c = await cookies();
  const token = c.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({ where: { id: sha256(token) }, include: { user: true } });
  if (!session || session.expiresAt < new Date()) return null;
  if (session.user.suspended) return null;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...safe } = session.user;
  return safe;
}

export async function requireUser() {
  const u = await getCurrentUser();
  if (!u) throw Errors.unauthorized();
  return u;
}

export async function requireAdmin() {
  const u = await getCurrentUser();
  if (!u) throw Errors.unauthorized();
  if (u.role !== "ADMIN") throw Errors.forbidden();
  return u;
}

export function requirePro(u: SafeUser) {
  if (u.plan !== "PRO" && u.plan !== "BUSINESS" && u.role !== "ADMIN") {
    throw Errors.forbidden("This feature is part of the Pro plan.");
  }
}

export function publicUser(u: SafeUser) {
  return { id: u.id, email: u.email, name: u.name, role: u.role, plan: u.plan, credits: u.credits, planRenewsAt: u.planRenewsAt };
}
