// GET /api/auth/callback: Google sends the user back here. Checks state, swaps the code for an ID token
// (server to Google over HTTPS with the client secret), checks the token and the allow-list, sets the session.
import { sign, verify, cookie, readCookie, allowList, SESSION_COOKIE, STATE_COOKIE, SESSION_HOURS, destination, brandLink, brandOn } from '../_lib/session.js';

const fail = (res, code) => {
  res.setHeader('Set-Cookie', cookie(STATE_COOKIE, '', 0));
  res.setHeader('Cache-Control', 'no-store');
  return res.redirect(302, '/admin-login?e=' + code);
};

export function checkIdToken(t, { clientId, nonce, domain, now = Date.now() }) {
  if (!t) return 'token';
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(t.iss)) return 'token';
  if (t.aud !== clientId) return 'token';
  if (typeof t.exp !== 'number' || t.exp * 1000 <= now) return 'token';
  if (t.nonce !== nonce) return 'token';
  if (t.email_verified !== true || typeof t.email !== 'string') return 'email';
  if (domain && t.hd !== domain) return 'domain';
  return null;
}

export default async function handler(req, res, fetchImpl = fetch) {
  const env = process.env;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const url = new URL(req.url, `https://${host}`);
  const code = url.searchParams.get('code'), state = url.searchParams.get('state');
  if (url.searchParams.get('error')) return fail(res, 'cancel');
  const st = await verify(readCookie(req.headers.cookie, STATE_COOKIE), env.SESSION_SECRET);
  if (!code || !st || st.state !== state) return fail(res, 'state');

  let token;
  try {
    const r = await fetchImpl('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `https://${host}/api/auth/callback`, grant_type: 'authorization_code'
      })
    });
    if (!r.ok) return fail(res, 'google');
    const idt = (await r.json()).id_token;
    // The token came straight from Google's token endpoint over TLS, so its signature need not be re-checked
    // (Google OpenID Connect docs); the claims are still checked below.
    token = JSON.parse(Buffer.from(String(idt).split('.')[1], 'base64url').toString('utf8'));
  } catch { return fail(res, 'google'); }

  const bad = checkIdToken(token, { clientId: env.GOOGLE_CLIENT_ID, nonce: st.nonce, domain: env.ADMIN_DOMAIN || 'sparkboats.eu' });
  if (bad) return fail(res, bad);
  const email = token.email.toLowerCase();
  if (!allowList(env.ADMIN_EMAILS).has(email)) {
    if (st.to !== 'brand' || !brandOn(env)) return fail(res, 'denied');
    // Colleagues outside ADMIN_EMAILS may open the brand hub, but get no /admin session.
    res.setHeader('Set-Cookie', cookie(STATE_COOKIE, '', 0));
    res.setHeader('Cache-Control', 'no-store');
    return res.redirect(302, await brandLink(email, env));
  }

  const exp = Date.now() + SESSION_HOURS * 3600 * 1000;
  const session = await sign({ email, name: String(token.name || '').slice(0, 80), exp }, env.SESSION_SECRET);
  res.setHeader('Set-Cookie', [cookie(STATE_COOKIE, '', 0), cookie(SESSION_COOKIE, session, SESSION_HOURS * 3600)]);
  res.setHeader('Cache-Control', 'no-store');
  return res.redirect(302, st.to === 'brand' ? await brandLink(email, env) : destination(st.to, env));
}
