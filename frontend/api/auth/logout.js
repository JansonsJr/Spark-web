// GET /api/auth/logout: ends the session.
import { cookie, SESSION_COOKIE } from '../_lib/session.js';

export default function handler(req, res) {
  res.setHeader('Set-Cookie', cookie(SESSION_COOKIE, '', 0));
  res.setHeader('Cache-Control', 'no-store');
  res.redirect(302, '/admin-login?e=out');
}
