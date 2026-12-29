// GET /api/auth/me: who is signed in (401 if nobody), and what is connected for the /admin start screen
// (yes/no only, no addresses). ?brand_key: the brand hub's PUBLIC key (not secret), for the hub's PASS_KEY,
// and web: the SHA-256 for its WEB_KEY_HASH.
import { currentUser, brandPublicKey } from '../_lib/session.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (new URL(req.url || '/', 'https://x').searchParams.has('brand_key')) {
    const k = await brandPublicKey(process.env);
    return k ? res.status(200).json(k) : res.status(404).json({ error: 'off' });
  }
  const u = await currentUser(req.headers.cookie, process.env);
  if (!u) return res.status(401).json({ error: 'signed_out' });
  const ok = v => { try { return new URL(String(v || '').trim()).protocol === 'https:'; } catch { return false; } };
  const e = process.env;
  return res.status(200).json({ email: u.email, name: u.name, role: u.role, exp: u.exp, status: { crm: ok(e.CRM_URL), saving: !!e.GITHUB_TOKEN, brandPdf: ok(e.BRAND_URL) } });
}
