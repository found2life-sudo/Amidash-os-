CREATE TABLE IF NOT EXISTS product_drafts (
  id TEXT PRIMARY KEY,
  agent_name TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  seller_country TEXT NOT NULL,
  currency TEXT NOT NULL,
  price_minor INTEGER NOT NULL CHECK(price_minor > 0),
  source_url TEXT NOT NULL,
  price_source_url TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  approval TEXT NOT NULL DEFAULT 'pending' CHECK(approval IN ('pending','approved','rejected')),
  created_at TEXT NOT NULL,
  UNIQUE(agent_name, idempotency_key)
);
CREATE INDEX IF NOT EXISTS product_drafts_agent_created ON product_drafts(agent_name, created_at DESC);
CREATE TABLE IF NOT EXISTS agent_api_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_name TEXT NOT NULL,
  action TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS agent_api_events_window ON agent_api_events(agent_name, created_at);
