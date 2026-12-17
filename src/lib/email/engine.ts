import "server-only";
import { promises as dns } from "dns";
import net from "net";
import { env } from "../env";
import { normalizeDomain } from "./parse";

export type EngineStatus = "VERIFIED" | "LIKELY" | "UNVERIFIED" | "NOT_FOUND";

export type EngineResult = {
  status: EngineStatus;
  email: string | null;
  confidence: number; // 0-100
  domain: string;
  catchAll: boolean | null;
  mx: string | null;
  reason: string;
  alternatives: { email: string; confidence: number }[];
};

/* ---------------- name handling ---------------- */

export function cleanName(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

/** Pattern list with prior weights (rough global frequency of corporate formats). */
const PATTERNS: { key: string; weight: number; build: (f: string, l: string) => string | null }[] = [
  { key: "first.last", weight: 40, build: (f, l) => (l ? `${f}.${l}` : null) },
  { key: "first", weight: 18, build: (f) => f },
  { key: "flast", weight: 14, build: (f, l) => (l ? `${f[0]}${l}` : null) },
  { key: "firstlast", weight: 8, build: (f, l) => (l ? `${f}${l}` : null) },
  { key: "firstl", weight: 5, build: (f, l) => (l ? `${f}${l[0]}` : null) },
  { key: "f.last", weight: 4, build: (f, l) => (l ? `${f[0]}.${l}` : null) },
  { key: "first_last", weight: 3, build: (f, l) => (l ? `${f}_${l}` : null) },
  { key: "last.first", weight: 2, build: (f, l) => (l ? `${l}.${f}` : null) },
  { key: "lastf", weight: 2, build: (f, l) => (l ? `${l}${f[0]}` : null) },
  { key: "last", weight: 1, build: (_f, l) => l || null },
  { key: "first-last", weight: 1, build: (f, l) => (l ? `${f}-${l}` : null) },
  { key: "fl", weight: 1, build: (f, l) => (l ? `${f[0]}${l[0]}` : null) },
];

export function generateCandidates(firstName: string, lastName: string, domain: string) {
  const f = cleanName(firstName);
  const l = cleanName(lastName);
  if (!f) return [];
  const seen = new Set<string>();
  const out: { email: string; pattern: string; weight: number }[] = [];
  for (const p of PATTERNS) {
    const local = p.build(f, l);
    if (!local || local.length > 64) continue;
    const email = `${local}@${domain}`;
    if (seen.has(email)) continue;
    seen.add(email);
    out.push({ email, pattern: p.key, weight: p.weight });
  }
  return out;
}

/* ---------------- DNS ---------------- */

const mxCache = new Map<string, { at: number; hosts: string[] }>();

export async function resolveMx(domain: string): Promise<string[]> {
  const c = mxCache.get(domain);
  if (c && Date.now() - c.at < 3600_000) return c.hosts;
  let hosts: string[] = [];
  try {
    const recs = await dns.resolveMx(domain);
    hosts = recs.sort((a, b) => a.priority - b.priority).map((r) => r.exchange).filter((h) => h && h !== ".");
  } catch {
    // RFC 5321 implicit MX: fall back to A record
    try {
      const a = await dns.resolve4(domain);
      if (a.length) hosts = [domain];
    } catch {
      hosts = [];
    }
  }
  mxCache.set(domain, { at: Date.now(), hosts });
  return hosts;
}

/** If user typed a company name ("Acme Corp"), try common TLDs and use the first with mail servers. */
export async function resolveCompanyDomain(input: string): Promise<string | null> {
  const direct = normalizeDomain(input);
  if (direct) return direct;
  const slug = cleanName(input.replace(/\b(inc|llc|ltd|pvt|private|limited|corp|corporation|co|technologies|tech)\b\.?/gi, ""));
  if (slug.length < 2) return null;
  for (const tld of ["com", "in", "io", "co", "co.in", "ai"]) {
    const d = `${slug}.${tld}`;
    if ((await resolveMx(d)).length) return d;
  }
  return null;
}

/* ---------------- SMTP ---------------- */

type RcptResult = { email: string; code: number };

type SmtpOutcome =
  | { ok: true; results: RcptResult[] }
  | { ok: false; reason: string };

/**
 * Opens a single SMTP session, issues one RCPT per address, never sends DATA.
 * Returns the RCPT reply code for each address.
 */
function smtpProbe(mxHost: string, addresses: string[]): Promise<SmtpOutcome> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: mxHost, port: 25 });
    const timeoutMs = env.SMTP_TIMEOUT_MS;
    let buffer = "";
    let step = 0;
    const results: RcptResult[] = [];
    let settled = false;

    const finish = (o: SmtpOutcome) => {
      if (settled) return;
      settled = true;
      try {
        socket.write("QUIT\r\n");
      } catch {
        /* ignore */
      }
      socket.destroy();
      resolve(o);
    };

    socket.setTimeout(timeoutMs, () => finish({ ok: false, reason: "SMTP timeout" }));
    socket.on("error", (e) => finish({ ok: false, reason: `SMTP connect failed: ${e.message}` }));
    socket.on("close", () => finish(results.length === addresses.length ? { ok: true, results } : { ok: false, reason: "SMTP closed early" }));

    const send = (line: string) => socket.write(line + "\r\n");

    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      // wait for a complete (possibly multiline) reply: last line is "NNN " not "NNN-"
      const lines = buffer.split("\r\n").filter(Boolean);
      const last = lines[lines.length - 1];
      if (!last || !/^\d{3} /.test(last) || !buffer.endsWith("\r\n")) return;
      const code = Number(last.slice(0, 3));
      buffer = "";

      if (step === 0) {
        if (code !== 220) return finish({ ok: false, reason: `Banner ${code}` });
        step = 1;
        return send(`EHLO ${env.SMTP_PROBE_HELO}`);
      }
      if (step === 1) {
        if (code !== 250) return finish({ ok: false, reason: `EHLO ${code}` });
        step = 2;
        return send(`MAIL FROM:<${env.SMTP_PROBE_FROM}>`);
      }
      if (step === 2) {
        if (code !== 250) return finish({ ok: false, reason: `MAIL FROM ${code}` });
        step = 3;
        return send(`RCPT TO:<${addresses[0]}>`);
      }
      if (step === 3) {
        results.push({ email: addresses[results.length], code });
        if (results.length < addresses.length) return send(`RCPT TO:<${addresses[results.length]}>`);
        return finish({ ok: true, results });
      }
    });
  });
}

const catchAllCache = new Map<string, { at: number; value: boolean }>();

/* ---------------- main ---------------- */

export async function findEmail(firstName: string, lastName: string, companyOrDomain: string): Promise<EngineResult> {
  const domain = await resolveCompanyDomain(companyOrDomain);
  const base = { catchAll: null, mx: null, alternatives: [] as EngineResult["alternatives"] };
  if (!domain) {
    return { ...base, status: "NOT_FOUND", email: null, confidence: 0, domain: companyOrDomain, reason: "We couldn't find a mail-enabled domain for that company. Try entering the website domain." };
  }
  const mxHosts = await resolveMx(domain);
  if (!mxHosts.length) {
    return { ...base, status: "NOT_FOUND", email: null, confidence: 0, domain, reason: "This domain doesn't accept email (no MX records)." };
  }
  const candidates = generateCandidates(firstName, lastName, domain);
  if (!candidates.length) {
    return { ...base, status: "NOT_FOUND", email: null, confidence: 0, domain, mx: mxHosts[0], reason: "Please provide a valid first name." };
  }
  const totalWeight = candidates.reduce((s, c) => s + c.weight, 0);
  const prior = (w: number) => Math.round((w / totalWeight) * 100);

  if (!env.SMTP_VERIFY_ENABLED) {
    const top = candidates[0];
    return { ...base, mx: mxHosts[0], domain, status: "UNVERIFIED", email: top.email, confidence: Math.min(35, prior(top.weight)), reason: "Mailbox verification is disabled. This is the most common pattern for this name." };
  }

  // First RCPT is a random address to detect catch-all, then the candidates (max 8 per session).
  const probeAddr = `zz${Math.random().toString(36).slice(2, 12)}nx@${domain}`;
  const toCheck = candidates.slice(0, 8);
  let outcome: SmtpOutcome = { ok: false, reason: "no MX tried" };
  for (const host of mxHosts.slice(0, 2)) {
    outcome = await smtpProbe(host, [probeAddr, ...toCheck.map((c) => c.email)]);
    if (outcome.ok) break;
  }

  if (!outcome.ok) {
    const top = candidates[0];
    return {
      ...base,
      mx: mxHosts[0],
      domain,
      status: "UNVERIFIED",
      email: top.email,
      confidence: Math.min(35, prior(top.weight)),
      reason: "The mail server didn't allow verification. This is the most common pattern, but it isn't confirmed.",
      alternatives: candidates.slice(1, 4).map((c) => ({ email: c.email, confidence: Math.min(25, prior(c.weight)) })),
    };
  }

  const [probe, ...rcpts] = outcome.results;
  const isAccept = (code: number) => code === 250 || code === 251;
  const isTempFail = (code: number) => code >= 400 && code < 500;
  const catchAll = isAccept(probe.code);
  catchAllCache.set(domain, { at: Date.now(), value: catchAll });

  if (catchAll) {
    const top = candidates[0];
    return {
      ...base,
      mx: mxHosts[0],
      domain,
      catchAll: true,
      status: "LIKELY",
      email: top.email,
      confidence: Math.max(55, Math.min(75, 50 + prior(top.weight))),
      reason: "This domain accepts all addresses (catch-all), so the mailbox can't be confirmed individually. This is the most likely format.",
      alternatives: candidates.slice(1, 3).map((c) => ({ email: c.email, confidence: Math.min(50, 30 + prior(c.weight)) })),
    };
  }

  const accepted = rcpts.filter((r) => isAccept(r.code));
  if (accepted.length) {
    const ranked = accepted
      .map((r) => ({ email: r.email, weight: toCheck.find((c) => c.email === r.email)!.weight }))
      .sort((a, b) => b.weight - a.weight);
    // Several accepted on a non-catch-all server usually means aliases, the top one is still verified.
    return {
      ...base,
      mx: mxHosts[0],
      domain,
      catchAll: false,
      status: "VERIFIED",
      email: ranked[0].email,
      confidence: ranked.length === 1 ? 97 : 92,
      reason: "The mail server confirmed this mailbox exists.",
      alternatives: ranked.slice(1, 3).map((r) => ({ email: r.email, confidence: 85 })),
    };
  }

  if (rcpts.some((r) => isTempFail(r.code))) {
    const top = candidates[0];
    return { ...base, mx: mxHosts[0], domain, catchAll: false, status: "UNVERIFIED", email: top.email, confidence: 25, reason: "The mail server temporarily deferred verification (greylisting). Try again later." };
  }

  return { ...base, mx: mxHosts[0], domain, catchAll: false, status: "NOT_FOUND", email: null, confidence: 0, reason: "None of the common address formats exist at this domain." };
}

/* ---------------- re-verify a known email ---------------- */

export type VerifyLabel = "valid" | "risky" | "invalid";

export async function verifyEmailAddress(email: string): Promise<{ email: string; label: VerifyLabel; reason: string }> {
  const m = email.trim().toLowerCase().match(/^([a-z0-9._%+-]{1,64})@([a-z0-9.-]+\.[a-z]{2,63})$/);
  if (!m) return { email, label: "invalid", reason: "Invalid format" };
  const domain = m[2];
  const mx = await resolveMx(domain);
  if (!mx.length) return { email, label: "invalid", reason: "Domain has no mail servers" };
  if (!env.SMTP_VERIFY_ENABLED) return { email, label: "risky", reason: "Mail server exists; mailbox not checked" };
  const probe = `zz${Math.random().toString(36).slice(2, 12)}nx@${domain}`;
  let o: SmtpOutcome = { ok: false, reason: "" };
  for (const host of mx.slice(0, 2)) {
    o = await smtpProbe(host, [probe, email.trim().toLowerCase()]);
    if (o.ok) break;
  }
  if (!o.ok) return { email, label: "risky", reason: "Mail server didn't allow verification" };
  const [p, r] = o.results;
  if (p.code === 250 || p.code === 251) return { email, label: "risky", reason: "Catch-all domain" };
  if (r.code === 250 || r.code === 251) return { email, label: "valid", reason: "Mailbox exists" };
  if (r.code >= 400 && r.code < 500) return { email, label: "risky", reason: "Temporarily deferred" };
  return { email, label: "invalid", reason: "Mailbox does not exist" };
}
