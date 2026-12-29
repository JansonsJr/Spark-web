// Signed session cookies for /admin. Web Crypto only, so the same code runs in
// the Node functions (api/auth/*) and in middleware.js (Edge).
// Cookie value: base64url(JSON payload) + "." + base64url(HMAC-SHA256(payload, SESSION_SECRET)).

export const SESSION_COOKIE = '__Host-spark_admin';
export const STATE_COOKIE = '__Host-spark_oauth';
export const SESSION_HOURS = 8;
export const ROLES = ['admin', 'editor', 'sales', 'viewer'];

const enc = new TextEncoder();
const b64u = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

async function key(secret) {
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET missing or too short');
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function sign(payload, secret) {
  const body = b64u(enc.encode(JSON.stringify(payload)));
  const mac = await crypto.subtle.sign('HMAC', await key(secret), enc.encode(body));
  return body + '.' + b64u(mac);
}

// Returns the payload, or null if the value is missing, tampered with or expired.
export async function verify(value, secret, now = Date.now()) {
  if (!value || typeof value !== 'string') return null;
  const [body, mac, extra] = value.split('.');
  if (!body || !mac || extra !== undefined) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await key(secret), unb64u(mac), enc.encode(body));
    if (!ok) return null;
    const p = JSON.parse(new TextDecoder().decode(unb64u(body)));
    if (!p || typeof p.exp !== 'number' || p.exp <= now) return null;
    return p;
  } catch { return null; }
}

// ADMIN_EMAILS: "a@x.eu,b@x.eu:editor". No role means admin.
export function allowList(env) {
  const map = new Map();
  for (const part of String(env || '').split(',')) {
    const [email, role] = part.trim().toLowerCase().split(':').map(s => s && s.trim());
    if (email && email.includes('@')) map.set(email, ROLES.includes(role) ? role : 'admin');
  }
  return map;
}

export function readCookie(header, name) {
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

export function cookie(name, value, maxAgeSec) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSec}`;
}

// The session is valid only while the e-mail is still on ADMIN_EMAILS; the role always comes from the list.
export async function currentUser(cookieHeader, env) {
  const p = await verify(readCookie(cookieHeader, SESSION_COOKIE), env.SESSION_SECRET);
  if (!p) return null;
  const role = allowList(env.ADMIN_EMAILS).get(String(p.email).toLowerCase());
  return role ? { email: p.email, name: p.name || '', role, exp: p.exp } : null;
}

// Where the sign-in page sends people (/admin itself is the start screen): the website panel, SPARK-CRM (own login) or the brandbook.
// CRM_URL / BRAND_URL are server settings, never written in a page: /api/auth/login redirects to them.
export const DESTS = ['site', 'crm', 'brand'];
// SPARK zīmola pārvaldība (the team's brand hub, already public); BRAND_URL overrides it.
const BRAND_HUB = 'https://claude.ai/artifact/2m8dDGLVBGA71GTexMoRkk';
const https = v => { try { const u = new URL(String(v || '').trim()); return u.protocol === 'https:' ? u.href : null; } catch { return null; } };
export function destination(to, env) {
  if (to === 'crm') { const c = https(env.CRM_URL); return c ? new URL('login', c.endsWith('/') ? c : c + '/').href : '/admin-login?e=nocrm'; }
  if (to === 'brand') return https(env.BRAND_URL) || BRAND_HUB;
  return '/admin';
}

// The brand hub on Cloudflare (BRAND_URL) opens only with a pass from here: signed (Ed25519), one minute, one use.
// The signing key is derived from SESSION_SECRET (HKDF, own label), so no extra secret is stored; the hub holds
// only the public half (GET /api/auth/me?brand_key). Changing SESSION_SECRET changes it: then update the hub's PASS_KEY and WEB_KEY_HASH.
export const brandOn = env => !!(https(env.BRAND_URL) && env.SESSION_SECRET);
const PKCS8_ED25519 = Uint8Array.from([0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20]);
export async function derive(env, label) { // 32 bytes from SESSION_SECRET, different for every label
  const ikm = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.SESSION_SECRET), 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: new TextEncoder().encode(label) }, ikm, 256));
}
const brandKey = env => signingKey(env, 'spark-brand-pass-v1');
export async function signingKey(env, label) {
  const seed = await derive(env, label);
  const der = new Uint8Array(48); der.set(PKCS8_ED25519); der.set(seed, 16);
  return crypto.subtle.importKey('pkcs8', der, { name: 'Ed25519' }, true, ['sign']);
}
// The key for reading the hub's website pictures (api/_lib/brand.js): derived too, never stored or shown. The hub knows only its SHA-256, WEB_KEY_HASH.
export const mediaKey = async env => brandOn(env) ? Buffer.from(await derive(env, 'spark-brand-media-v1')).toString('base64url') : null;
export async function brandPublicKey(env) {
  if (!brandOn(env)) return null;
  const { kty, crv, x } = await crypto.subtle.exportKey('jwk', await brandKey(env));
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(await mediaKey(env)));
  return { kty, crv, x, web: Buffer.from(h).toString('hex') };
}
export async function brandLink(email, env, now = Date.now()) {
  if (!brandOn(env)) return destination('brand', env);
  const hub = https(env.BRAND_URL), key = await brandKey(env);
  const p = Buffer.from(JSON.stringify({ email, aud: new URL(hub).host, exp: now + 60000, jti: crypto.randomUUID() })).toString('base64url');
  const s = Buffer.from(await crypto.subtle.sign({ name: 'Ed25519' }, key, new TextEncoder().encode(p))).toString('base64url');
  return new URL('/_enter?t=' + p + '.' + s, hub).href;
}
