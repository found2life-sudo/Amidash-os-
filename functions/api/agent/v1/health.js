import { json } from '../../../_lib/agent.js';

export async function onRequestGet() {
  return json({
    service: 'Shop2Ami Agent API',
    api_version: 'v1',
    status: 'online',
    note: 'Product listings created by agents remain pending administrator approval.',
  });
}
