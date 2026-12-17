import { route } from "@/lib/api";
import { requirePro, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Errors } from "@/lib/errors";
import { fileResponse } from "@/lib/export";

export const GET = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser();
  requirePro(user);
  const list = await db.savedList.findFirst({ where: { id: params.id, userId: user.id }, include: { items: { orderBy: { createdAt: "asc" } } } });
  if (!list) throw Errors.notFound("List not found.");
  return fileResponse(
    list.items.map((i) => ({ first_name: i.firstName, last_name: i.lastName, domain: i.domain, email: i.email ?? "", status: i.status, confidence: i.confidence })),
    ["first_name", "last_name", "domain", "email", "status", "confidence"],
    list.name,
    req.nextUrl.searchParams.get("format") ?? "csv",
  );
});
