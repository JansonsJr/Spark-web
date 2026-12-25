// Access checks for the /admin API. Reads need a session; writes also need an allowed role,
// a same-origin request and the X-Spark-Admin header (a custom header cannot be sent cross-site without CORS).
import { currentUser } from './session.js';

export const CAN_EDIT = ['admin', 'editor'];

export async function guard(req, res, { write = false, roles = null } = {}) {
  res.setHeader('Cache-Control', 'no-store');
  const u = await currentUser(req.headers.cookie, process.env).catch(() => null);
  if (!u) { res.status(401).json({ error: 'signed_out' }); return null; }
  if (roles && !roles.includes(u.role)) { res.status(403).json({ error: 'role' }); return null; }
  if (!write) return u;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  let origin = null; try { origin = new URL(req.headers.origin).host; } catch {}
  if (origin !== host || req.headers['x-spark-admin'] !== '1') { res.status(403).json({ error: 'bad_origin' }); return null; }
  if (!roles && !CAN_EDIT.includes(u.role)) { res.status(403).json({ error: 'role' }); return null; }
  return u;
}

// GitHub errors -> short codes the /admin UI understands.
export function ghError(res, e) {
  if (e.code === 'no_token') return res.status(503).json({ error: 'no_token' });
  if (e.code === 'conflict' || e.status === 409) return res.status(409).json({ error: 'conflict' });
  if (['bad_text', 'bad_file', 'locked', 'not_used', 'too_big'].includes(e.code)) return res.status(400).json({ error: e.code, n: e.n });
  if (e.code === 'no_brand' || e.code === 'brand') return res.status(503).json({ error: e.code });
  if (e.status === 401 || e.status === 403) return res.status(502).json({ error: 'github_auth' });
  return res.status(502).json({ error: 'github' });
}
