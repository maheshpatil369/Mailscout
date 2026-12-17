# MailScout: professional email finder

Next.js 15 (App Router) · TypeScript · Tailwind · Prisma · PostgreSQL. ₹6 per found email, no result = no charge.

> **Brand name:** "MailScout" is a placeholder. Change it in `src/config/site.ts` (plus `package.json` name). All placeholder copy, stats, the grievance officer, and the address are in that same file.

## Quick start (local)

```bash
cp .env.example .env            # set DATABASE_URL, APP_SECRET (openssl rand -hex 32), ADMIN_PASSWORD
npm install
npx prisma generate             # npm 11 blocks postinstall scripts by default
npx prisma migrate deploy       # or: npm run db:push
npm run db:seed                 # creates the admin user from ADMIN_EMAIL / ADMIN_PASSWORD
npm run dev                     # http://localhost:3000, admin at /admin
```

## Folder structure

```
prisma/
  schema.prisma            all models (users, sessions, IP usage, visitors, search logs, payments,
                           credit ledger, tracking links/clicks, errors, settings, lists, bulk jobs, API keys)
  migrations/0001_init     initial SQL migration
  seed.ts                  admin user + default settings
scripts/cleanup.ts         90-day retention purge (run daily as a Railway cron)
src/
  config/site.ts           brand, copy, placeholder stats, credit packs, plans
  lib/
    api.ts                 route() wrapper: JSON, zod errors → friendly messages, every error → ErrorLog
    auth.ts                bcrypt + DB sessions in an httpOnly cookie, requireUser/requireAdmin/requirePro
    ip.ts                  x-forwarded-for parsing that resists spoofing (TRUSTED_PROXY_HOPS)
    usage.ts               free-trial logic: per-IP + signed cookie, atomic reserve/refund, credit charging
    email/engine.ts        candidates → MX → SMTP RCPT probe → catch-all detection → ranking
    email/parse.ts         LinkedIn URL / handle → name (URL text only, no fetching)
    ratelimit.ts           in-memory fixed-window limiter (swap for Redis if you scale out)
    settings.ts, retention.ts, export.ts (CSV/XLSX, formula-injection safe), validators.ts (zod)
  components/              UI primitives, header/footer, finder tool, admin table/charts, preloader
  app/
    (site)/                public pages, finder, auth, payment, account, pro/* (plan-gated layout)
    admin/                 role-gated layout (server-side) + overview, visitors, users, logs, errors,
                           links, plans, jobs, settings
    api/                   every DB/secret/SMTP operation; admin & pro APIs re-check role/plan
    r/[id]/route.ts        click tracking redirect
```

## How the important parts work

**Free-trial limit.** Two counters: `IpUsage.freeUsed` (by client IP) and `Visitor.freeUsed` (by an HMAC-signed httpOnly cookie). A search is allowed only if **both** are under the limit. Clearing cookies doesn't reset it, and neither does switching IP while keeping the cookie. One unit is reserved atomically *before* the engine runs (a conditional `UPDATE … WHERE freeUsed < limit`, so it's race-safe) and refunded if the result isn't Verified/Likely. Logged-in users spend credits first, then any remaining free tries. Limit precedence: user override → IP override → global setting (default 3, max 10).

**Client IP.** `x-forwarded-for` is read from the right, skipping `TRUSTED_PROXY_HOPS` entries (Railway = 1). Client-supplied values further left are ignored.

**Email engine.** Generates 12 patterns (first.last, first, flast, firstlast, firstl, f.last, …), resolves MX (falling back to A), opens one SMTP session per lookup, and sends `RCPT TO` for a random address (catch-all probe) plus up to 8 candidates. It never sends `DATA`.
- Mailbox accepted on a non-catch-all server → **Verified** (charged)
- Catch-all server → top pattern as **Likely** (charged)
- SMTP blocked, timed out, or greylisted → top pattern as **Unverified** (free)
- No MX, or every candidate rejected → **Not found** (free)

**Privacy.** Search logs store name, domain, and status only, never the found email. Users can delete their history or account from `/account`. Pro saved lists and bulk results belong to the user and can be deleted (bulk jobs expire after 30 days).

## Railway deployment

1. Push this repo to GitHub.
2. In Railway, create a **New Project → Deploy from GitHub repo**.
3. Add a **PostgreSQL** service. In your web service's **Variables**, add `DATABASE_URL = ${{Postgres.DATABASE_URL}}`.
4. Add the remaining variables from `.env.example`:
   `APP_SECRET` (64 hex chars), `APP_URL` (your https Railway/custom domain), `PAYMENT_MODE=demo`, `TRUSTED_PROXY_HOPS=1`, `SMTP_PROBE_FROM`, `SMTP_PROBE_HELO`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
5. Deploy. `railway.json` builds the app and runs `prisma migrate deploy` before `npm start`. The health check is `/api/health`.
6. Create the admin user once: `railway run npm run db:seed`, or use the service shell.
7. **Retention cron:** add a second service from the same repo with start command `npm run cleanup` and cron schedule `0 3 * * *`.
8. Add a custom domain under **Settings → Networking**, then update `APP_URL`.

### ⚠️ Outbound port 25 (SMTP verification)
Most cloud hosts, Railway included, block or restrict outbound port 25. Without it every probe fails, and results come back as **Unverified** (free). Options:
- Ask Railway support whether port 25 can be opened for your plan, or
- Run `lib/email/engine.ts`'s `smtpProbe` on a small VPS that allows port 25 (Hetzner/OVH after an unblock request), exposed as an internal HTTP service, or
- Use a verification API for the RCPT step.

Use a real domain you control for `SMTP_PROBE_FROM`/`SMTP_PROBE_HELO`, with valid SPF/PTR records, or many servers will refuse probes.

## Payments: TODO (Razorpay)
`PAYMENT_MODE=demo` adds credits instantly and is labelled "demo" throughout the UI. To go live:
1. `POST /api/payment/order` creates a Razorpay order (amount from `creditPacks`, server-side only).
2. The client opens Razorpay Checkout.
3. `POST /api/payment/verify` checks `HMAC_SHA256(order_id|payment_id, KEY_SECRET)`.
4. The `/api/payment/webhook` handler (`payment.captured`, `subscription.charged`) is the source of truth, made idempotent on the payment id.
5. Pro uses the Razorpay Subscriptions API. See the TODOs in `api/payment/demo` and `api/plan/upgrade`.

## Before launch checklist
- [ ] Replace the brand, placeholder copy, stats, grievance officer, and address in `src/config/site.ts`
- [ ] Have Privacy Policy and Terms reviewed by a lawyer
- [ ] Confirm outbound port 25 works and the probe domain has SPF/PTR
- [ ] Integrate Razorpay and set `PAYMENT_MODE=razorpay`
- [ ] Schedule the cleanup cron
- [ ] If running more than one instance, move rate limiting to Redis and bulk processing to a worker
