# Service order tracking: how it works and how to deploy it

## What it does

| Who | Where | What |
| --- | --- | --- |
| Customer | `/order` (`/ne/order`) | Places an order. Gets a tracking code such as `NOS-2026-7K3M9QXA` on screen at once, with Copy, Track and WhatsApp buttons. Each service page has an "Order online" button that pre-selects the service. |
| Customer | `/track-order` (`/ne/track-order`) | Enters the code. Sees service, order date, current status, last update, estimated completion (if set), the team's public remark, a progress timeline and the status history. Links like `/track-order?code=NOS-…` open straight to the result. |
| Staff | `/admin` | Sign in, dashboard counts (total, pending, processing, completed), search by tracking code, customer name or phone, filter by status and service, paginated list with Copy buttons. |
| Staff | `/admin/orders/new` | Create an order for a walk-in or phone customer; the tracking code is generated on save. |
| Staff | `/admin/orders/{id}` | Change status with a customer-visible remark, edit customer and service details, estimated completion and private internal notes, and see the full history with who changed what and when. |

Statuses: Order Received, Pending Verification, Documents Required, Verified, Processing, On Hold, Completed, Rejected, Cancelled. The public timeline follows Received → Pending Verification → Verified → Processing → Completed; Documents Required and On Hold show as "Action needed" on the step they pause.

## Architecture

Everything runs inside the existing app: Next.js 16 on **Cloudflare Workers** (OpenNext) with **D1**. Workers already serves this site's static pages from its assets binding, which is what Cloudflare Pages would do, so no Pages project or migration is needed and the site stays one deployment (one URL, one set of secrets). The repo's architecture rule is not to change platforms without owner approval.

```
browser ──► Worker (Next.js)
             ├─ static pages: /order, /track-order (EN + NE)
             ├─ /api/orders          POST  public, rate-limited, returns tracking code only
             ├─ /api/track           GET   public, rate-limited, returns no personal data
             ├─ /api/admin/login     POST  sets HttpOnly session cookie
             ├─ /api/admin/logout    POST
             ├─ /api/admin/orders    GET list/search/filter, POST create
             ├─ /api/admin/orders/:id        GET detail, PATCH edit
             ├─ /api/admin/orders/:id/status POST change status + public remark
             ├─ /api/admin/stats     GET
             └─ /admin pages (server-rendered, session checked on the server)
                      │
                      ▼
                 D1 database "nepalonlinesewa" (binding DB)
```

Code: `src/server/` (data layer, auth, validation, rate limits), `src/app/api/`, `src/app/admin/`, `src/components/TrackOrder.tsx`, `src/components/OrderForm.tsx`, `src/components/admin/`.

## Database (migration `drizzle/0001_order_tracking.sql`)

| Table | Purpose | Keys and indexes |
| --- | --- | --- |
| `customers` | name, phone (digits with country code), email, address | indexes on phone and name |
| `service_orders` | tracking code, customer, service (slug + name snapshot), status, public remark, internal notes, customer message, estimated completion, source, assigned staff, created by, completed at | **unique** tracking code; FKs to customers (restrict delete) and admin_users; indexes on status, service, customer, created_at, assigned_to |
| `order_status_history` | every status change with from/to, public remark, who, when | FK to service_orders (cascade); index (order_id, created_at) |
| `admin_users` | staff accounts: email, name, password hash, role (super_admin, admin, staff), failed logins, lock time | **unique** email |
| `admin_sessions` | SHA-256 of each session token, expiry | FK to admin_users (cascade) |
| `rate_limits` | fixed-window counters | PK (key, window_start) |

Timestamps are Unix seconds. The earlier `0000_init.sql` (full CMS schema) is unchanged; its `service_requests` table is not used by this feature.

## Security

- **Public data is whitelisted.** `getPublicTracking` selects fields one by one; names, phones, emails, addresses, the customer's message, internal notes and staff names can never reach `/api/track`. A test checks this.
- **Codes are unguessable.** 40 random bits from the platform CSPRNG (about 1.1 trillion codes per year) in Crockford base32, with a unique index and retry on collision. Combined with 30 lookups per 10 minutes per IP, guessing a code is impractical.
- **Admin auth.** PBKDF2-SHA256, 100,000 iterations (the most Workers' Web Crypto allows), 16-byte salt per password. Sessions are 32-byte random tokens; only their SHA-256 is stored. The cookie is `__Host-`, `HttpOnly`, `Secure`, `SameSite=Strict`, 12 hours. 5 wrong passwords lock the account for 15 minutes; 10 login attempts per IP per 15 minutes. Unknown emails take as long as wrong passwords.
- **Authorization on the server.** Every admin API route goes through `withAdmin`; every admin page through `requireAdminPage`. Staff accounts only see and change orders assigned to them; admins and super admins see all.
- **CSRF.** Every state-changing request must carry this site's `Origin` and a JSON body, on top of `SameSite=Strict`.
- **Input.** Zod validates and cleans every field (length limits, control characters, phone and email formats, known service slugs, status enum). All SQL goes through Drizzle as parameterised statements; search terms escape `%` and `_`.
- **Rate limits** (D1, atomic upsert): tracking 30 / 10 min, orders 5 / hour, login 10 / 15 min per IP. IPs are stored only as salted hashes (`IP_HASH_SALT`).
- **No secrets in code.** The only secret is `IP_HASH_SALT` (Worker secret). The D1 database ID in `wrangler.jsonc` is not a secret. Admin passwords never leave the computer they are typed on.
- **Documents.** This feature stores no customer documents; the order form tells customers not to type passport, citizenship or bank numbers. Private R2 document storage stays in the Secure Documents phase.

Known difference from the master spec: it asks for Argon2id. Argon2id needs a WebAssembly build and more CPU time than the Workers Free plan allows per request, so this uses PBKDF2 at the Workers maximum, as the existing schema already planned. Swapping later is possible because the hash string records its algorithm.

## Deploy (one time)

You need Node 22, a Cloudflare login (`npx wrangler login`) and this branch.

```bash
cd apps/web
npm ci

# 1. Create the database (free plan: 5 GB, 5 million reads/day)
npx wrangler d1 create nepalonlinesewa
#    → copy the printed database_id into wrangler.jsonc (replace 00000000-…)
npx wrangler types --env-interface CloudflareEnv   # refresh binding types

# 2. Create the tables
npm run db:migrate:remote

# 3. Set the IP-hash secret (any long random string; keep it, do not commit it)
openssl rand -base64 32 | npx wrangler secret put IP_HASH_SALT

# 4. Create the owner's admin account (password typed at a hidden prompt, min 12 characters)
npm run admin:create -- --email you@example.com --name "Laxman Bhatta" --role super_admin --remote

# 5. Deploy to the workers.dev preview URL and test there
npm run cf:deploy
```

Then open `https://nepalonlinesewa-web.<your-subdomain>.workers.dev/admin/login`, create a test order on `/order`, and track it on `/track-order`.

**Before merging this branch into `main`:** steps 1 to 3 must be done and the real `database_id` committed, because the deploy workflow now applies migrations and deploys on every push to `main`. The GitHub secret `CLOUDFLARE_API_TOKEN` must have the **D1: Edit** permission in addition to Workers.

### Custom domain (only after owner sign-off)

Cloudflare dashboard → Workers & Pages → `nepalonlinesewa-web` → Settings → Domains & Routes → Add → Custom domain → `www.nepalonlinesewa.com.np`. The domain's DNS must be on Cloudflare. The current one-page site stays as rollback until you switch.

### More staff

```bash
npm run admin:create -- --email staff@example.com --name "Staff Name" --role staff --remote
```
Running it again for an existing email resets the password, unlocks the account and signs it out everywhere.

## Costs

All of this fits Cloudflare's free tiers for a business of this size: Workers Free (100,000 requests/day), D1 Free (5 GB, 5 million row reads and 100,000 row writes per day). Each order lookup is about 3 reads plus 1 write (rate limit). No paid services are added.

## Local development and tests

```bash
npm run db:migrate:local
ADMIN_PASSWORD='choose-a-local-password' npm run admin:create -- --email owner@test.local --name Owner --role super_admin --local
npm run dev                      # http://localhost:3000
npm test                         # unit + D1 integration tests (real local D1)
npm run cf:preview               # built Worker on http://localhost:8787
bash scripts/e2e-orders.sh       # 34 end-to-end HTTP checks against cf:preview (local only)
```

## Rollback

- Code: redeploy the previous Worker version (Cloudflare dashboard → Deployments → Rollback, or `npx wrangler rollback`), or revert the merge commit.
- Database: the migration only adds tables, so the old code ignores them. D1 Time Travel can restore the database to any minute in the last 30 days: `npx wrangler d1 time-travel restore nepalonlinesewa --timestamp=<ISO time>`.

## Not included yet

- Customer notifications by SMS or email when the status changes.
- Assigning orders to staff from the UI (staff orders are assigned to their creator; admins see all).
- Customer document upload to private R2 (Secure Documents phase).
- An admin screen to manage staff accounts (use `admin:create` for now).
- Audit log entries for admin actions beyond the status history.
