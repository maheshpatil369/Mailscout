import { route, parseBody } from "@/lib/api";
import { createSession, publicUser, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { limits, rateLimit } from "@/lib/ratelimit";
import { linkVisitorToUser } from "@/lib/usage";
import { loginSchema } from "@/lib/validators";

export const POST = route(async (req, { ip }) => {
  rateLimit(`auth:ip:${ip}`, limits.authPerIpMinute, 60_000);
  const body = await parseBody(req, loginSchema);
  rateLimit(`auth:email:${body.email}`, 10, 15 * 60_000);
  const user = await db.user.findUnique({ where: { email: body.email } });
  const ok = !!user && (await verifyPassword(body.password, user.passwordHash));
  await db.loginEvent.create({ data: { userId: user?.id, email: body.email, ip, userAgent: req.headers.get("user-agent")?.slice(0, 300), success: ok && !user?.suspended } });
  if (!ok || !user) throw new ApiError(401, "Incorrect email or password.", "bad_credentials");
  if (user.suspended) throw new ApiError(403, "This account is suspended. Please contact support.", "suspended");
  await createSession(user.id);
  await linkVisitorToUser(user.id);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...safe } = user;
  return { user: publicUser(safe) };
});
