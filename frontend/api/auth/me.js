// GET /api/auth/me: who is signed in (401 if nobody), and what is connected for the /admin start screen
// (yes/no only, no addresses).
import { currentUser } from '../_lib/session.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const u = await currentUser(req.headers.cookie, process.env);
  if (!u) return res.status(401).json({ error: 'signed_out' });
  const ok = v => { try { return new URL(String(v || '').trim()).protocol === 'https:'; } catch { return false; } };
  const e = process.env;
  return res.status(200).json({ email: u.email, name: u.name, role: u.role, exp: u.exp, status: { crm: ok(e.CRM_URL), saving: !!e.GITHUB_TOKEN, brandPdf: ok(e.BRAND_URL) } });
}
