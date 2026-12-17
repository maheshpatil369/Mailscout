import "server-only";
import { createHmac, createHash, randomBytes, timingSafeEqual } from "crypto";
import { env } from "./env";

export function sha256(s: string) {
  return createHash("sha256").update(s).digest("hex");
}

export function randomToken(bytes = 32) {
  return randomBytes(bytes).toString("base64url");
}

export function sign(value: string) {
  const mac = createHmac("sha256", env.APP_SECRET).update(value).digest("base64url");
  return `${value}.${mac}`;
}

export function unsign(signed: string | undefined | null): string | null {
  if (!signed) return null;
  const i = signed.lastIndexOf(".");
  if (i < 1) return null;
  const value = signed.slice(0, i);
  const expected = Buffer.from(sign(value));
  const got = Buffer.from(signed);
  if (expected.length !== got.length || !timingSafeEqual(expected, got)) return null;
  return value;
}
