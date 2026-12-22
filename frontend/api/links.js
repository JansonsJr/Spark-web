// GET /api/links: addresses for the /admin entrance, only after sign-in (never on the public login page).
//   CRM_URL   SPARK-CRM address (it keeps its own login). The test address changes on every restart, so it is a server setting.
//   BRAND_URL the brandbook PDF where the team keeps it (for example a Google Drive link limited to sparkboats.eu).
//             The repository is public, so the PDF is never put in it.
import { guard } from './_lib/guard.js';

const https = v => { try { const u = new URL(String(v || '').trim()); return u.protocol === 'https:' ? u.href : null; } catch { return null; } };

export default async function handler(req, res) {
  const u = await guard(req, res);
  if (!u) return;
  return res.status(200).json({ crm: https(process.env.CRM_URL), brand: https(process.env.BRAND_URL) });
}
