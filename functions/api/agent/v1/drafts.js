import { authorize, json, readJson, rateLimit, validHttpsUrl } from '../../../_lib/agent.js';

const CURRENCIES = new Set(['INR','USD','GBP','EUR','CAD','AUD','SGD','JPY','CHF','NZD']);
const CATEGORIES = new Set(['Electronics','Fashion','Beauty','Home','Kitchen','Sports','Toys','Accessories','Automotive','Other']);
const clean = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';

export async function onRequestGet({ request, env }) {
  const agent = await authorize(request, env, 'drafts:read');
  if (!agent) return json({ error: 'A valid Shop2Ami agent key with drafts:read is required.' }, 401);
  if (!env.DB) return json({ error: 'Shop2Ami D1 database is not configured.' }, 503);
  const url = new URL(request.url);
  const limit = Math.max(1, Math.min(100, Number(url.searchParams.get('limit') || 25)));
  const result = await env.DB.prepare(
    'SELECT id, name, category, seller_country, currency, price_minor, source_url, price_source_url, payload_json, approval, created_at FROM product_drafts WHERE agent_name = ? ORDER BY created_at DESC LIMIT ?'
  ).bind(agent.agent, limit).all();
  return json({ drafts: result.results || [] });
}

export async function onRequestPost({ request, env }) {
  const agent = await authorize(request, env, 'drafts:create');
  if (!agent) return json({ error: 'A valid Shop2Ami agent key with drafts:create is required.' }, 401);
  if (!env.DB) return json({ error: 'Shop2Ami D1 database is not configured.' }, 503);
  let body;
  try { body = await readJson(request); } catch (error) { return json({ error: error.message }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'A JSON object is required.' }, 400);
  const idempotencyKey = clean(request.headers.get('Idempotency-Key') || body.idempotency_key, 128);
  if (!/^[A-Za-z0-9._:-]{8,128}$/.test(idempotencyKey)) return json({ error: 'Provide an Idempotency-Key of 8 to 128 safe characters.' }, 400);
  const name = clean(body.name, 160);
  const description = clean(body.description, 5000);
  const category = clean(body.category, 32);
  const sellerCountry = clean(body.seller_country, 80);
  const sellerName = clean(body.seller_name, 120);
  const supplierCompany = clean(body.supplier_company, 160);
  const currency = clean(body.currency, 3).toUpperCase();
  const sourceUrl = clean(body.source_url, 1000);
  const priceSourceUrl = clean(body.price_source_url, 1000);
  const priceMinor = Number(body.price_minor);
  const stock = body.stock == null ? null : Number(body.stock);
  if (name.length < 2 || description.length < 10 || !CATEGORIES.has(category) || !sellerCountry || !sellerName || !supplierCompany) {
    return json({ error: 'Provide name, description, category, seller country, seller name and supplier company.' }, 400);
  }
  if (!CURRENCIES.has(currency) || !Number.isSafeInteger(priceMinor) || priceMinor <= 0) return json({ error: 'price_minor must be a positive integer in a supported original currency.' }, 400);
  if (!validHttpsUrl(sourceUrl) || !validHttpsUrl(priceSourceUrl)) return json({ error: 'Verified HTTPS product and price source URLs are required.' }, 400);
  if (stock !== null && (!Number.isSafeInteger(stock) || stock < 0)) return json({ error: 'stock must be a non-negative whole number.' }, 400);
  const images = Array.isArray(body.image_urls) ? body.image_urls.slice(0, 8).map((x) => clean(x, 1000)) : [];
  if (images.some((x) => !validHttpsUrl(x))) return json({ error: 'Each product image must use an HTTPS URL.' }, 400);
  const videoUrl = clean(body.video_url, 1000);
  if (videoUrl && !validHttpsUrl(videoUrl)) return json({ error: 'Product video must use an HTTPS URL.' }, 400);
  if (!await rateLimit(env.DB, agent.agent)) return json({ error: 'Draft limit reached for this agent. Try again in one minute.' }, 429);

  const payload = {
    name, description, category, seller_country: sellerCountry, seller_name: sellerName,
    supplier_company: supplierCompany, currency, price_minor: priceMinor,
    source_url: sourceUrl, price_source_url: priceSourceUrl, stock,
    image_urls: images, video_url: videoUrl || null,
    shipping_minor: body.shipping_minor == null ? null : Number(body.shipping_minor),
    shipping_source_url: body.shipping_source_url ? clean(body.shipping_source_url, 1000) : null,
    source_label: 'Agent-submitted; source links require administrator review',
  };
  if (payload.shipping_minor !== null && (!Number.isSafeInteger(payload.shipping_minor) || payload.shipping_minor < 0)) return json({ error: 'shipping_minor must be a non-negative whole number.' }, 400);
  if (payload.shipping_source_url && !validHttpsUrl(payload.shipping_source_url)) return json({ error: 'shipping_source_url must use HTTPS.' }, 400);
  const requestHash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(payload)));
  const requestHashHex = [...new Uint8Array(requestHash)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO product_drafts (id, agent_name, idempotency_key, request_hash, name, category, seller_country, currency, price_minor, source_url, price_source_url, payload_json, approval, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
     ON CONFLICT(agent_name, idempotency_key) DO NOTHING`
  ).bind(id, agent.agent, idempotencyKey, requestHashHex, name, category, sellerCountry, currency, priceMinor, sourceUrl, priceSourceUrl, JSON.stringify(payload), now).run();
  const saved = await env.DB.prepare('SELECT id, request_hash, approval, created_at FROM product_drafts WHERE agent_name = ? AND idempotency_key = ?')
    .bind(agent.agent, idempotencyKey).first();
  if (!saved) return json({ error: 'Draft could not be saved.' }, 500);
  if (saved.request_hash !== requestHashHex) return json({ error: 'This idempotency key was already used for different draft data.' }, 409);
  return json({ draft: { id: saved.id, name, approval: saved.approval, created_at: saved.created_at }, message: 'Draft saved for administrator review; it is not published.' }, 201);
}
