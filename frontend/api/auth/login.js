// GET /api/auth/login: starts Google sign-in. Saves state + nonce in a short signed cookie.
import { sign, cookie, STATE_COOKIE } from '../_lib/session.js';

export default async function handler(req, res) {
  const { GOOGLE_CLIENT_ID, SESSION_SECRET } = process.env;
  if (!GOOGLE_CLIENT_ID || !SESSION_SECRET) return res.status(500).send('Sign-in is not configured');
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  const state = rnd(), nonce = rnd();
  const exp = Date.now() + 10 * 60 * 1000;
  res.setHeader('Set-Cookie', cookie(STATE_COOKIE, await sign({ state, nonce, exp }, SESSION_SECRET), 600));
  res.setHeader('Cache-Control', 'no-store');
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
