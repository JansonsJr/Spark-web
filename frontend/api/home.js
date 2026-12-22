// GET /api/home: what is connected, for the /admin start screen. Only after sign-in; gives no addresses
// (the CRM and brand links go through /api/go).
import { guard } from './_lib/guard.js';

const https = v => { try { return new URL(String(v || '').trim()).protocol === 'https:'; } catch { return false; } };

export default async function handler(req, res) {
  const u = await guard(req, res);
  if (!u) return;
  const e = process.env;
  return res.status(200).json({ crm: https(e.CRM_URL), saving: !!e.GITHUB_TOKEN, brandPdf: https(e.BRAND_URL) });
}
