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

// The brand hub on Cloudflare opens only with a pass from here: signed (Ed25519), one minute, one use.
// BRAND_PASS_KEY = private key (PKCS#8, base64), a server setting; the hub holds only the public key.
export async function brandLink(email, env, now = Date.now()) {
  const hub = https(env.BRAND_URL);
  if (!hub || !env.BRAND_PASS_KEY) return destination('brand', env);
  const key = await crypto.subtle.importKey('pkcs8', Buffer.from(env.BRAND_PASS_KEY, 'base64'), { name: 'Ed25519' }, false, ['sign']);
  const p = Buffer.from(JSON.stringify({ email, aud: new URL(hub).host, exp: now + 60000, jti: crypto.randomUUID() })).toString('base64url');
  const s = Buffer.from(await crypto.subtle.sign({ name: 'Ed25519' }, key, new TextEncoder().encode(p))).toString('base64url');
  return new URL('/_enter?t=' + p + '.' + s, hub).href;
}
