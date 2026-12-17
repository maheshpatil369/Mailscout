import "server-only";

function req(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === "") {
    if (process.env.NODE_ENV === "production") throw new Error(`Missing env var ${name}`);
    return "";
  }
  return v;
}

export const env = {
  get APP_SECRET() {
    const s = req("APP_SECRET", process.env.NODE_ENV === "production" ? undefined : "dev-insecure-secret");
    if (process.env.NODE_ENV === "production" && s.length < 32) throw new Error("APP_SECRET must be >= 32 chars");
    return s;
  },
  get APP_URL() {
    return req("APP_URL", "http://localhost:3000").replace(/\/$/, "");
  },
  get PAYMENT_MODE() {
    return (process.env.PAYMENT_MODE ?? "demo") as "demo" | "razorpay";
  },
  get SMTP_PROBE_FROM() {
    return process.env.SMTP_PROBE_FROM || "verify@example.com";
  },
  get SMTP_PROBE_HELO() {
    return process.env.SMTP_PROBE_HELO || "example.com";
  },
  get SMTP_TIMEOUT_MS() {
    return Number(process.env.SMTP_TIMEOUT_MS || 8000);
  },
  get SMTP_VERIFY_ENABLED() {
    return process.env.SMTP_VERIFY_ENABLED !== "false";
  },
  get TRUSTED_PROXY_HOPS() {
    return Math.max(0, Number(process.env.TRUSTED_PROXY_HOPS ?? 1));
  },
};

/** Secure cookies whenever the app is served over HTTPS (Railway), but still usable on http://localhost. */
export const secureCookies = () => env.APP_URL.startsWith("https://");
