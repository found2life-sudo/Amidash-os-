# Shop2Ami — World Shopping

A standalone international marketplace project, built separately from Amidash OS.

## Local preview

From the project directory:

```powershell
pnpm install
node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3000
```

Open http://127.0.0.1:3000. For a production static export, run `node node_modules/next/dist/bin/next build`; the deployable site is written to `out/`. The pnpm store uses copy/hoisted settings in `.npmrc` for Windows environments that block symlinks.

This first delivery is an interactive storefront preview with sample products, search, origin/category filtering, wishlist and cart state saved in the browser. All sample prices are USD display examples and clearly labeled; there is no live FX conversion, payment processing, checkout, account authentication, supplier feed, or production order database connected.

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS, and Lucide icons. The build exports a static site for Cloudflare Pages. A Supabase schema starter lives in `database/schema.sql`; it must be applied and wired to server-side routes before accepting real users or orders.

## Configuration

Copy `.env.example` to `.env.local` and fill only credentials for services you have authorized. Never commit `.env.local` or expose the Supabase service role key in browser code.

- Supabase URL and public anon key: authentication/database client setup.
- Supabase service role: server-only administrative tasks.
- AmidashX connection: the companion AmidashX workspace has a server-side Product Factory panel. Its production connection still needs the deployed Shop2Ami URL and a scoped agent token; see `docs/amidash-integration.md`.
- Exchange-rate provider: optional server-side provider needed before converted amounts can be displayed. Until then, no converted price is shown.
- Supplier credentials: CJdropshipping, AliExpress and affiliates each require official API/partner approval. No supplier catalog is connected.

## Current limits

This is a reviewable storefront prototype, not a launch-ready commerce backend. The buyer, seller and admin service flows still need production routes, verified email/auth, account recovery, upload storage, order workflow, shipping/tax rules, payment provider, moderation, audit retention, and security review. Checkout is intentionally disabled. New sellers/products need a server-side approval policy. Sample marketplace data is fictional and must never be represented as genuine listings.

## Shop2Ami Agent API

Cloudflare Pages Functions provide `GET /api/agent/v1/health`, `GET /api/agent/v1/capabilities`, and authenticated `GET|POST /api/agent/v1/drafts`. Agents use a scoped bearer token configured as the Cloudflare secret `SHOP2AMI_AGENT_KEYS`, a JSON map of agent names to their token and scopes. Use only `capabilities:read`, `drafts:read`, and `drafts:create`; never grant publishing, payment, payout, or order scopes. Product and price source URLs are required. `Idempotency-Key` prevents duplicate drafts. Requests are size-limited and rate-limited; every new listing is saved as `pending` and is not publicly listed.

Apply `migrations/0001_agent_api.sql` to the bound Cloudflare D1 database, replace the placeholder `database_id` in `wrangler.toml`, and configure `SHOP2AMI_AGENT_KEYS` as a Cloudflare secret before using the API. The web interface is a static export; API endpoints execute as separate Pages Functions. Use `wrangler pages dev out --d1 DB=<database-id>` for a local full-stack preview.

### Connect from AmidashX

The AmidashX Company workspace has a Product Factory integration panel. Configure a deployed Cloudflare `pages.dev`/`workers.dev` URL and a dedicated restricted Shop2Ami agent token there. Amidash stores the token encrypted in its local database using a key derived from the persistent `AMIDASH_SESSION_SECRET`. Keep that secret stable across restarts and backups. The integration proxies requests server-to-server, so the token is not exposed to browser JavaScript. Product drafts require source URLs and remain pending administrator review.

## Cloudflare Pages

The project includes `wrangler.toml`, a static export, and a GitHub Actions workflow. The workflow builds on pushes to `main`; it deploys only after the Cloudflare repository secrets are configured and the placeholder D1 ID has been replaced. Create the Cloudflare Pages project and D1 database, apply `migrations/0001_agent_api.sql`, bind the database as `DB`, and add `SHOP2AMI_AGENT_KEYS` as a Cloudflare secret. See `docs/DEPLOYMENT.md` for the full sequence.

For a manual deploy after configuring Cloudflare:

```powershell
node node_modules/next/dist/bin/next build
pnpm dlx wrangler pages deploy out --project-name shop2ami
```

Or connect the repository with build command `pnpm build` and output directory `out`. No domain purchase is needed; Cloudflare assigns a `pages.dev` URL. Keep secrets out of the static site: all privileged integrations require server functions or an authenticated backend.

## Files

- `src/app`: storefront and responsive styles
- `database/schema.sql`: Supabase schema starter with approval and audit tables/RLS
- `docs/amidash-integration.md`: inspected integration surface and safe connection plan
- `docs/DEPLOYMENT.md`: deployment steps and credentials checklist
