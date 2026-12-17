import { z } from "zod";
import { route, parseBody } from "@/lib/api";
import { requirePro, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Errors } from "@/lib/errors";

const item = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().max(60).default(""),
  domain: z.string().trim().min(1).max(253),
  email: z.string().trim().email().max(254).nullable().optional(),
  status: z.enum(["VERIFIED", "LIKELY", "UNVERIFIED", "NOT_FOUND", "ERROR"]),
  confidence: z.number().int().min(0).max(100).default(0),
});

const schema = z.union([z.object({ items: z.array(item).min(1).max(500) }), z.object({ fromJobId: z.string().min(1), onlyFound: z.boolean().default(true) })]);

async function own(id: string) {
  const user = await requireUser();
  requirePro(user);
  const list = await db.savedList.findFirst({ where: { id, userId: user.id } });
  if (!list) throw Errors.notFound("List not found.");
  return { user, list };
}

export const POST = route<{ id: string }>(async (req, { params }) => {
  const { user, list } = await own(params.id);
  const b = await parseBody(req, schema);
  let data: z.infer<typeof item>[];
  if ("fromJobId" in b) {
    const job = await db.bulkJob.findFirst({ where: { id: b.fromJobId, userId: user.id } });
    if (!job) throw Errors.notFound("Job not found.");
    const rows = await db.bulkRow.findMany({ where: { jobId: job.id, done: true, ...(b.onlyFound ? { status: { in: ["VERIFIED", "LIKELY"] } } : {}) } });
    data = rows.map((r) => ({ firstName: r.firstName, lastName: r.lastName, domain: r.domain, email: r.email, status: r.status ?? "ERROR", confidence: r.confidence }));
  } else data = b.items;
  const current = await db.listItem.count({ where: { listId: list.id } });
  if (current + data.length > 5000) throw Errors.badRequest("Lists can hold up to 5,000 contacts.");
  await db.listItem.createMany({ data: data.map((d) => ({ ...d, email: d.email ?? null, listId: list.id })) });
  await db.savedList.update({ where: { id: list.id }, data: { updatedAt: new Date() } });
  return { added: data.length };
});

export const DELETE = route<{ id: string }>(async (req, { params }) => {
  const { list } = await own(params.id);
  const itemId = req.nextUrl.searchParams.get("itemId");
  if (!itemId) throw Errors.badRequest("Missing itemId.");
  await db.listItem.deleteMany({ where: { id: itemId, listId: list.id } });
  return { ok: true };
});
