export const json = (data, status = 200) => Response.json(data, {
  status,
  headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
});

const encoder = new TextEncoder();
const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (value) => hex(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
const constantEqual = (a, b) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

export async function authorize(request, env, requiredScope) {
  const bearer = request.headers.get('Authorization') || '';
  const token = /^Bearer ([A-Za-z0-9._~-]{40,200})$/i.exec(bearer)?.[1] || '';
  if (!token || !env.SHOP2AMI_AGENT_KEYS) return null;
  let keys;
  try { keys = JSON.parse(env.SHOP2AMI_AGENT_KEYS); } catch { return null; }
  if (!keys || typeof keys !== 'object' || Array.isArray(keys)) return null;
  const presented = await sha256(token);
  for (const [agent, config] of Object.entries(keys)) {
    if (!config || typeof config.token !== 'string' || !Array.isArray(config.scopes)) continue;
    const expected = await sha256(config.token);
    if (constantEqual(presented, expected) && config.scopes.includes(requiredScope)) {
      return { agent: String(agent).slice(0, 64), scopes: config.scopes };
    }
  }
  return null;
}

export function validHttpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && url.hostname.includes('.');
  } catch { return false; }
}

export async function readJson(request, maxBytes = 64 * 1024) {
  const length = Number(request.headers.get('Content-Length') || 0);
  if (length > maxBytes) throw new Error('Request body is too large.');
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxBytes) throw new Error('Request body is too large.');
  try { return JSON.parse(text); } catch { throw new Error('Request body must be valid JSON.'); }
}

export async function rateLimit(db, agent, limit = 40) {
  const since = new Date(Date.now() - 60_000).toISOString();
  const row = await db.prepare('SELECT COUNT(*) AS n FROM agent_api_events WHERE agent_name = ? AND created_at >= ?')
    .bind(agent, since).first();
  if ((row?.n || 0) >= limit) return false;
  await db.prepare('INSERT INTO agent_api_events (agent_name, action, created_at) VALUES (?, ?, ?)')
    .bind(agent, 'draft_create', new Date().toISOString()).run();
  return true;
}
