import { authorize, json } from '../../../_lib/agent.js';

export async function onRequestGet({ request, env }) {
  const agent = await authorize(request, env, 'capabilities:read');
  if (!agent) return json({ error: 'A valid Shop2Ami agent key with capabilities:read is required.' }, 401);
  return json({
    service: 'Shop2Ami Agent API', api_version: 'v1', agent: agent.agent,
    capabilities: [
      { id: 'product_draft.create', scope: 'drafts:create', writes: 'pending_product_draft', approval_required: true },
      { id: 'product_draft.list', scope: 'drafts:read', writes: false },
    ],
    unavailable_without_credentials: ['live_exchange_rates', 'supplier_catalogs', 'checkout', 'payments', 'orders', 'seller_payouts'],
  });
}
