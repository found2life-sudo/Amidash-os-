# Shop2Ami Agent API v1

Base URL: your deployed Cloudflare Pages URL. All write operations require a bearer token configured in the `SHOP2AMI_AGENT_KEYS` secret.

## Scopes

- `capabilities:read` — inspect available agent actions.
- `drafts:read` — list this agent's drafts.
- `drafts:create` — create pending product drafts.

The generated token file is gitignored. Rotate a key by generating a new one, updating the Cloudflare secret and Amidash connection, and deleting/revoking the previous key from deployment configuration.

## Endpoints

- `GET /api/agent/v1/health` — public API health/version.
- `GET /api/agent/v1/capabilities` — bearer token; requires `capabilities:read`.
- `GET /api/agent/v1/drafts?limit=25` — bearer token; requires `drafts:read`.
- `POST /api/agent/v1/drafts` — bearer token; requires `drafts:create`; send a unique `Idempotency-Key` header.

The draft JSON requires `name`, `description`, `category`, `seller_country`, `seller_name`, `supplier_company`, `currency`, `price_minor`, `source_url`, and `price_source_url`. `price_minor` is an integer amount in the currency's minor units (e.g. USD $12.34 is `1234`; JPY ¥1234 is `1234`). Optional fields include stock, image URLs, HTTPS video URL, shipping amount and source. Drafts are always `pending` and are not published.

## Example

```http
POST /api/agent/v1/drafts HTTP/1.1
Authorization: Bearer <agent-token>
Content-Type: application/json
Idempotency-Key: amidash-<unique-request-id>
```

```json
{
  "name": "Handwoven market tote",
  "description": "Owner-reviewed product copy based on supplier details.",
  "category": "Fashion",
  "seller_country": "India",
  "seller_name": "House of Nila",
  "supplier_company": "Supplier legal name",
  "currency": "INR",
  "price_minor": 349900,
  "source_url": "https://supplier.example/product/123",
  "price_source_url": "https://supplier.example/product/123",
  "image_urls": []
}
```

Only use authentic supplier product and price URLs. AI-generated copy is not proof of price, origin, inventory, certification, rights, or product claims.
