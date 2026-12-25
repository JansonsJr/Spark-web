// Enquiries that wait while the CRM is down. Store = the Cloudflare Worker in queue/ (own database, EU).
// Env QUEUE_URL = the Worker's https address; missing = off. No key to set: the encryption and signing keys come from
// SESSION_SECRET (HKDF, own labels). The Worker sees only encrypted enquiries and holds only the public half of the signing key
// (GET /api/lead?queue_key). Changing SESSION_SECRET makes waiting enquiries unreadable: let the queue empty first, then update PASS_KEY.
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import { derive, signingKey } from './session.js';

export const QUEUE_ID = /^p-[0-9a-f]{40}$/;
const env = process.env;
const base = () => { try { const u = new URL(env.QUEUE_URL); return u.protocol === 'https:' ? u : null; } catch { return null; } };
export const queueOn = () => !!(base() && env.SESSION_SECRET);
const signer = () => signingKey(env, 'spark-lead-queue-sign-v1');

export async function queuePublicKey() {
  if (!env.SESSION_SECRET) return null;
  const { kty, crv, x } = await crypto.subtle.exportKey('jwk', await signer());
  return { kty, crv, x };
}

async function ask(msg, deps = {}) {
  if (!queueOn()) return null;
  const u = base(), body = JSON.stringify({ ...msg, aud: u.host, exp: Date.now() + 60000 });
  const sig = Buffer.from(await crypto.subtle.sign({ name: 'Ed25519' }, await signer(), new TextEncoder().encode(body))).toString('base64url');
  const r = await (deps.fetch || fetch)(u.href, { method: 'POST', headers: { 'content-type': 'application/json', 'x-sig': sig }, body, redirect: 'error', signal: AbortSignal.timeout(4000) });
  if (r.status !== 200) throw new Error('queue status ' + r.status);
  return r.json();
}

// The id is the client's link: the same enquiry gives the same one, nobody else can work it out.
export async function queuePut(body, deps, same = body) { // same = what makes two enquiries the same one
  const id = 'p-' + createHmac('sha256', await derive(env, 'spark-lead-queue-id-v1')).update(same).digest('hex').slice(0, 40);
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', await derive(env, 'spark-lead-queue-enc-v1'), iv); c.setAAD(Buffer.from(id));
  const data = Buffer.concat([iv, c.update(body, 'utf8'), c.final(), c.getAuthTag()]).toString('base64url');
  if (!(await ask({ op: 'put', id, data }, deps))?.ok) throw new Error('queue did not confirm');
  return id;
}
export async function queueNext(deps) {
  const key = await derive(env, 'spark-lead-queue-enc-v1'), out = [];
  for (const { id, data } of (await ask({ op: 'next' }, deps)).items) try {
    const b = Buffer.from(data, 'base64url'), d = createDecipheriv('aes-256-gcm', key, b.subarray(0, 12)); d.setAAD(Buffer.from(id)); d.setAuthTag(b.subarray(-16));
    out.push({ id, body: d.update(b.subarray(12, -16), undefined, 'utf8') + d.final('utf8') });
  } catch { console.error('queue item unreadable'); }
  return out;
}
export const queueDone = (id, token, deps) => ask({ op: 'done', id, token }, deps);
export const queueGet = async (id, deps) => (await ask({ op: 'get', id }, deps))?.item || null; // { token } or null
