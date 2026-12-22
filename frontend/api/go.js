// GET /api/go?to=site|crm|brand: from the sign-in page when already signed in. Without a session it starts
// Google sign-in for that place. The CRM and brandbook addresses are never in the public page.
import { currentUser, destination, DESTS } from './_lib/session.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const t = new URL(req.url, 'https://x').searchParams.get('to');
  const to = DESTS.includes(t) ? t : 'site';
  const u = await currentUser(req.headers.cookie, process.env).catch(() => null);
  if (!u) return res.redirect(302, '/api/auth/login?to=' + to);
  return res.redirect(302, destination(to, process.env));
}
