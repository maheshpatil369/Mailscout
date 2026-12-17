import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/ip";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const link = await db.trackingLink.findUnique({ where: { id } }).catch(() => null);
  if (!link) return NextResponse.redirect(new URL("/", req.url), 302);
  // Fire and forget, never block the redirect on logging.
  db.click
    .create({
      data: {
        linkId: link.id,
        ip: getClientIp(req.headers),
        userAgent: req.headers.get("user-agent")?.slice(0, 400),
        referrer: req.headers.get("referer")?.slice(0, 500),
      },
    })
    .catch(() => {});
  return NextResponse.redirect(link.targetUrl, 302);
}
