import { route } from "@/lib/api";
import { getCurrentUser, publicUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const u = await getCurrentUser();
  return { user: u ? publicUser(u) : null };
});
