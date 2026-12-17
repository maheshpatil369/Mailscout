import { route } from "@/lib/api";
import { getCurrentUser, publicUser } from "@/lib/auth";
import { getUsageState } from "@/lib/usage";

export const dynamic = "force-dynamic";

export const GET = route(async (req, { ip }) => {
  const user = await getCurrentUser();
  const s = await getUsageState(ip, req.headers.get("user-agent"), user);
  return {
    freeLimit: s.freeLimit,
    freeUsed: s.freeUsed,
    freeLeft: s.freeLeft,
    blocked: s.blocked,
    user: user ? publicUser(user) : null,
  };
});
