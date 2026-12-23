// What the browser sends about a boat, checked the same way for a new enquiry (api/lead.js) and a changed offer (crm.js).
// limits = { text field: most characters }; other fields are dropped, empty ones left out.
export const bad = field => Object.assign(new Error('bad_field'), { code: 'bad_field', field });

export function pickFields(b, host, limits) {
  const x = {};
  for (const [k, max] of Object.entries(limits)) {
    const v = b[k] ?? '';
    if (typeof v !== 'string' || v.trim().length > max) throw bad(k);
    if (v.trim()) x[k] = v.trim();
  }
  for (const k of ['options', 'option_codes']) {
    const o = b[k] ?? [];
    if (!Array.isArray(o) || o.length > 30 || o.some(s => typeof s !== 'string' || s.length > 255)) throw bad(k);
    if (o.length) x[k] = o;
  }
  if (b.gelcoat_hex) {
    if (!/^#[0-9a-f]{6}$/i.test(b.gelcoat_hex)) throw bad('gelcoat_hex');
    x.gelcoat_hex = b.gelcoat_hex;
  }
  if (b.deck_design) {
    if (!['standard', 'custom'].includes(b.deck_design)) throw bad('deck_design');
    const c = b.deck_colors ?? [], n = b.deck_design === 'standard' ? 1 : 2;
    if (!Array.isArray(c) || c.length !== n || c.some(s => typeof s !== 'string' || !/^#[0-9a-f]{6}$/i.test(s))) throw bad('deck_colors');
    if (n === 2 && !['spark', 'own'].includes(b.deck_logo)) throw bad('deck_logo');
    Object.assign(x, { deck_design: b.deck_design, deck_colors: c, ...(n === 2 && { deck_logo: b.deck_logo }) });
  }
  if (x.configuration_url) {
    let u; try { u = new URL(x.configuration_url); } catch {}
    if (!u || !/^https?:$/.test(u.protocol) || u.host !== host) throw bad('configuration_url');
  }
  return x;
}
