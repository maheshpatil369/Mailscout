import { route, parseBody } from "@/lib/api";
import { createSession, hashPassword, publicUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { limits, rateLimit } from "@/lib/ratelimit";
import { linkVisitorToUser } from "@/lib/usage";
import { signupSchema } from "@/lib/validators";

export const POST = route(async (req, { ip }) => {
  rateLimit(`auth:ip:${ip}`, limits.authPerIpMinute, 60_000);
  const body = await parseBody(req, signupSchema);
  const exists = await db.user.findUnique({ where: { email: body.email } });
  if (exists) throw new ApiError(409, "An account with this email already exists. Try logging in.", "email_taken");
  const user = await db.user.create({ data: { email: body.email, name: body.name, passwordHash: await hashPassword(body.password) } });
  await createSession(user.id);
  await linkVisitorToUser(user.id);
  await db.loginEvent.create({ data: { userId: user.id, email: user.email, ip, userAgent: req.headers.get("user-agent")?.slice(0, 300), success: true, kind: "signup" } });
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...safe } = user;
  return { user: publicUser(safe) };
});
