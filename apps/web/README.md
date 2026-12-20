# Nepal Online Sewa — main web app

Next.js 16 (App Router, TypeScript, Tailwind CSS 4) deployed to Cloudflare Workers with the
OpenNext adapter. Data: Cloudflare D1 (Drizzle ORM), files: R2, cache/sessions: KV.

**Order tracking** (customer orders, `/track-order`, `/admin`): see [docs/ORDER-TRACKING.md](docs/ORDER-TRACKING.md)
for how it works, security, and deployment.

Planning documents (audit, architecture, schema, roadmap, costs) live in the project doc
"Nepal Online Sewa: Phase 1 audit and architecture".

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Local dev server with Cloudflare bindings emulated |
| `npm run build` | Next.js production build |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` | ESLint |
| `npm run cf:build` | Build the Cloudflare Worker bundle (`.open-next/`) |
| `npm run cf:preview` | Run the Worker bundle locally in workerd |
| `npm run cf:deploy` | Deploy to Cloudflare (needs `CLOUDFLARE_API_TOKEN`) |
| `npm run db:generate` | Generate SQL migrations from `src/db/schema.ts` |
| `npm run db:migrate:local` / `db:migrate:remote` | Apply migrations to D1 |
| `npm run admin:create -- --email … --name … --role … --local\|--remote` | Create or reset an admin account |

## Layout

```
src/app/[lang]/        public pages; English served at /, Nepali at /ne (rewrites in next.config.ts)
src/components/        shared UI (Header, Footer, Logo, ServiceCard, Icon)
src/content/           migrated seed content from the old site (catalogue, business settings)
src/db/schema.ts       full D1 schema for all modules (users, services, pricing, promotions,
                       requests, blog, prompts, media, settings, audit logs)
src/dictionaries/      UI strings (en, ne) — Nepali strings need owner review
src/lib/               content access layer and i18n helpers
drizzle/               generated SQL migrations
public/brand/          official logo, unmodified (currently the 288×280 JPEG from the old site)
```

## Rules baked into the code

- Prices are never hard-coded. Unset price = "Price on request". Government/third-party fees are
  stored separately from the Nepal Online Sewa service charge.
- Only `published` services appear publicly. Services from the brief that are not on the live
  site are `draft` until the owner confirms them.
- Testimonials need `verified_at` set by an admin before they can be published.
- AI-assisted blog posts need a human reviewer before publishing.
- Customer documents go to the private `DOCUMENTS` R2 bucket only.

## First deployment (one time)

1. `npx wrangler login` (or set `CLOUDFLARE_API_TOKEN` as a secret in CI — never commit it).
2. `npx wrangler d1 create nepalonlinesewa` → put the id in `wrangler.jsonc`.
3. `npx wrangler kv namespace create CACHE` → put the id in `wrangler.jsonc`.
4. `npx wrangler r2 bucket create nos-media` and `npx wrangler r2 bucket create nos-documents`.
5. `npm run db:migrate:remote`, then `npm run cf:deploy`.
6. Test on the `*.workers.dev` URL. Only after owner sign-off, attach `www.nepalonlinesewa.com.np`
   as a custom domain (the current one-page site stays as rollback).

## Known limitations (Dec 2026)

- Cache Components are disabled: OpenNext does not fully support them on Cloudflare yet.
- `proxy.ts` (middleware) is avoided; locale routing uses config rewrites.
