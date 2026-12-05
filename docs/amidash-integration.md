# AmidashX integration notes

## What was inspected

The existing Amidash OS is at `Documents/Codex/2026-11-28/ek/outputs/amidash-os`. It is a Python local application, not an existing Shop2Ami service. Its README says optional Pipecat/LiveKit profiles need their own worker and credentials, and warns that a reported “ready” capability does not mean it is wired into the assistant request path. Its `/api/v1/*` API is reserved for Amidash's own status, videos, memory, and Brain operations. Existing credentials were not copied or modified.

## Integration status

AmidashX now has owner-signed-in proxy routes under `/api/company/shop2ami`, and its Company workspace Product Factory panel can save a Cloudflare deployment URL and dedicated Shop2Ami token. Tokens are encrypted at rest from the persistent `AMIDASH_SESSION_SECRET`, are never returned to browser code after saving, and are never sent to log tables. The proxy restricts endpoints to Cloudflare Pages/Workers hostnames (or explicit local dev) to limit SSRF risk. This integration is code-complete but not yet connected because no deployed Shop2Ami API hostname or API token exists yet.

## Proposed Shop2Ami agent boundary

Shop2Ami exposes authenticated `GET /api/agent/v1/capabilities`, `GET /api/agent/v1/drafts`, and `POST /api/agent/v1/drafts`. Use token scopes `capabilities:read`, `drafts:read`, and `drafts:create`; create tokens with least privilege. Writes require source URLs, exact original currency/price in minor units, and an `Idempotency-Key`. New listings remain `pending`. AmidashX can use its configured local agent to draft descriptions from owner-provided product details, then send a listing to this API. It does not research verified prices or supplier inventory yet. Log records include IDs/status, not API tokens or payloads.

Local/Cloudflare D1 setup and the restricted token still need to be configured. No API key, price source, supplier feed, payment, public listing, or checkout is configured.
