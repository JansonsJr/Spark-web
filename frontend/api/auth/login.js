// GET /api/auth/login?to=site|crm|brand: CRM has its own users, so it goes straight to the CRM's /login.
// Already signed in: straight to the place. Otherwise starts Google sign-in; state, nonce and the place
// go in a short signed cookie. No address is written in the public pages.
import { sign, cookie, STATE_COOKIE, DESTS, currentUser, destination, brandLink } from '../_lib/session.js';

export default async function handler(req, res) {
  let to = 'site'; try { const t = new URL(req.url || '/', 'https://x').searchParams.get('to'); if (DESTS.includes(t)) to = t; } catch {}
  res.setHeader('Cache-Control', 'no-store');
  if (to === 'crm') return res.redirect(302, destination(to, process.env));
  const u = await currentUser(req.headers.cookie, process.env).catch(() => null);
  if (u) return res.redirect(302, to === 'brand' ? await brandLink(u.email, process.env) : destination(to, process.env));
  const { GOOGLE_CLIENT_ID, SESSION_SECRET } = process.env;
  if (!GOOGLE_CLIENT_ID || !SESSION_SECRET) return res.status(500).send('Sign-in is not configured');
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  const state = rnd(), nonce = rnd();
  const exp = Date.now() + 10 * 60 * 1000;
  res.setHeader('Set-Cookie', cookie(STATE_COOKIE, await sign({ state, nonce, exp, to }, SESSION_SECRET), 600));
  const q = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: `https://${host}/api/auth/callback`,
    response_type: 'code',
    scope: 'openid email profile',
    state, nonce,
    prompt: 'select_account',
    hd: process.env.ADMIN_DOMAIN || 'sparkboats.eu'
  });
  res.redirect(302, 'https://accounts.google.com/o/oauth2/v2/auth?' + q);
}
