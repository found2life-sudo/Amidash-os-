## Continuous deployment

`.github/workflows/cloudflare-pages.yml` builds and deploys `out/` plus the Pages Functions when code is pushed to GitHub `main`. Configure `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as repository Actions secrets. Create the Cloudflare Pages project and D1 database, replace the D1 placeholder ID in `wrangler.toml`, apply `migrations/0001_agent_api.sql`, then bind `DB` to the Pages project. Add `SHOP2AMI_AGENT_KEYS` as a Cloudflare secret. The deploy workflow cannot run until Cloudflare credentials and the database exist.

GitHub Pages serves static files only; it does not run the authenticated draft API or D1 bindings. The included workflow deploys to Cloudflare Pages from GitHub because the agent API requires server-side Functions and a database.
