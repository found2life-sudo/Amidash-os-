import { randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

const token = `shop2ami_live_${randomBytes(48).toString('base64url')}`;
const config = { 'amidashx-shop2ami': { token, scopes: ['capabilities:read', 'drafts:read', 'drafts:create'] } };
const secret = JSON.stringify(config);
await writeFile('.agent-secret.json', secret + '\n', { flag: 'wx' });
await writeFile('.dev.vars', `SHOP2AMI_AGENT_KEYS=${secret}\n`, { flag: 'wx' });
console.log('Created .agent-secret.json and .dev.vars (both gitignored). Use the generated token only in AmidashX Product Factory. Keep it private.');
