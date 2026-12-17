import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodTypeAny, type output } from "zod";
import { db } from "./db";
import { ApiError } from "./errors";
import { getClientIp } from "./ip";
import { getCurrentUser } from "./auth";

type Ctx<P> = { params: Promise<P> };
type Handler<P> = (req: NextRequest, ctx: { params: P; ip: string }) => Promise<Response | unknown>;

/** Wraps a route handler: consistent JSON, friendly errors, and every error persisted to ErrorLog. */
export function route<P = Record<string, string>>(handler: Handler<P>) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    const ip = getClientIp(req.headers);
    try {
      const params = (ctx?.params ? await ctx.params : {}) as P;
      const res = await handler(req, { params, ip });
      if (res instanceof Response) return res;
      return NextResponse.json(res ?? { ok: true });
    } catch (err) {
      return handleError(err, req, ip);
    }
  };
}

async function handleError(err: unknown, req: NextRequest, ip: string) {
  let status = 500;
  let message = "Something went wrong on our side. Please try again.";
  let code = "internal";
  let details: unknown;

  if (err instanceof ApiError) {
    status = err.status;
    message = err.message;
    code = err.code ?? "error";
    details = err.details;
  } else if (err instanceof ZodError) {
    status = 400;
    code = "validation";
    message = err.issues[0]?.message ?? "Invalid input.";
    details = err.flatten().fieldErrors;
  }

  // Persist every API error (4xx included, per spec). Never let logging crash the response.
  try {
    const user = await getCurrentUser().catch(() => null);
    const e = err instanceof Error ? err : new Error(String(err));
    await db.errorLog.create({
      data: {
        route: `${req.method} ${req.nextUrl.pathname}`.slice(0, 200),
        message: (status >= 500 ? e.message : message).slice(0, 1000),
        stack: status >= 500 ? e.stack?.slice(0, 5000) : null,
        status,
        userId: user?.id,
        ip,
      },
    });
  } catch {
    /* ignore */
  }
  if (status >= 500) console.error(err);
  return NextResponse.json({ error: { message, code, details } }, { status });
}

export async function parseBody<S extends ZodTypeAny>(req: NextRequest, schema: S): Promise<output<S>> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new ApiError(400, "Invalid request body.", "bad_json");
  }
  return schema.parse(json);
}

export function parseQuery<S extends ZodTypeAny>(req: NextRequest, schema: S): output<S> {
  return schema.parse(Object.fromEntries(req.nextUrl.searchParams));
}
