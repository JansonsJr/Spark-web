// GET /api/auth/me: who is signed in. 401 if nobody.
import { currentUser } from '../_lib/session.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const u = await currentUser(req.headers.cookie, process.env);
  if (!u) return res.status(401).json({ error: 'signed_out' });
  return res.status(200).json({ email: u.email, name: u.name, role: u.role, exp: u.exp });
}
