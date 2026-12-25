// Generates derived pages from the English sources (same output as the old tools/build_pages.py).
// Pure function: build(read, today) -> { 'st270.html': ..., 'lv/index.html': ..., 'sitemap.xml': ..., ... }
// Used by tools/build_pages.mjs (command line) and by /api/content (saving from /admin).

export const SITE = 'https://www.sparkboats.eu';

// path (no .html) -> EN/LV title and description
export const META = {
  '': { en_t: null, lv_t: 'Laivas ar elektromotoru, ražotas Latvijā | SPARK Boats',
    lv_d: 'Vieglas laivas ar elektromotoru un ūdensstrūklu, oglekļa un stikla šķiedras korpuss. Ražotas Rīgā. 20 mezgli, līdz 6 cilvēkiem. ST330 no 33 800 € bez PVN.' },
  'st-series': { lv_t: 'SPARK ST330 laiva ar elektromotoru: cena un specifikācija',
    lv_d: 'ST330: 3,35 m motorlaiva ar 15 kW laivas elektromotoru un ūdensstrūklu. Oglekļa un stikla šķiedras korpuss, 20 mezgli. Ražota Latvijā. No 33 800 € bez PVN.' },
  'st270': { en_t: 'SPARK ST270 Small Electric Jet Boat and Tender: Coming Soon',
    en_d: 'SPARK ST270: a small motorised boat and electric dinghy with a jet drive, made in Latvia, EU. Coming soon. See the 3D design and join the waitlist.',
    lv_t: 'SPARK ST270 laiva ar elektromotoru: drīzumā',
    lv_d: 'SPARK ST270: mazāka laiva ar elektromotoru un ūdensstrūklu, ražota Latvijā. Drīzumā. Apskatiet 3D modeli un piesakieties gaidīšanas sarakstam.' },
  'explore': { lv_t: 'Pirkt elektrisko laivu: SPARK ST330 konfigurators un cena',
    lv_d: 'Izvēlieties laivas korpusa un klāja krāsas un aprīkojumu un uzreiz redziet cenu. Vai izvēlieties SPARK laivu, kas gatava piegādei.' },
  'about': { lv_t: 'Par SPARK Boats | Laivu ražotājs Rīgā',
    lv_d: 'Mēs projektējam un būvējam vieglas elektriskās laivas no oglekļa un stikla šķiedras Rīgas ostā. Kontakti un biežāk uzdotie jautājumi.' },
};
export const PAGES = { '': 'index.html', 'st-series': 'st-series.html', 'st270': 'st270.html', 'explore': 'explore.html', 'about': 'about.html' };
// English source pages that /admin may edit (st270 and lv/* are generated from them)
export const SOURCES = ['index.html', 'st-series.html', 'explore.html', 'about.html'];

const url = (path, lv = false) => SITE + (lv ? '/lv' : '') + '/' + path;
// String.replace with a plain string treats $ specially; these helpers never do.
const rep1 = (s, a, b) => { const i = s.indexOf(a); return i < 0 ? s : s.slice(0, i) + b + s.slice(i + a.length); };
const repAll = (s, a, b) => s.split(a).join(b);

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', ndash: '\u2013', mdash: '\u2014', hellip: '\u2026', euro: '\u20ac', rsquo: '\u2019', lsquo: '\u2018', rdquo: '\u201d', ldquo: '\u201c', times: '\u00d7', deg: '\u00b0', middot: '\u00b7' };
export function unescapeHtml(s) {
  return s.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ENT[e] ?? (ENT[e.toLowerCase()] ?? m);
  });
}
const dumps = (o) => JSON.stringify(o);

function setMeta(s, title, desc, path, lv) {
  s = s.replace(/(<title[^>]*>)[^<]*(<\/title>)/, (m, a, b) => a + title + b);
  s = s.replace(/(<meta property="og:title" content=")[^"]*"/g, (m, a) => a + title + '"');
  s = s.replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*"/g, (m, a) => a + desc + '"');
  s = s.replace(/(<link rel="canonical" href=")[^"]*"/g, (m, a) => a + url(path, lv) + '"');
  s = s.replace(/(<meta property="og:url" content=")[^"]*"/g, (m, a) => a + url(path, lv) + '"');
  return s;
}

function hreflang(s, path) {
  s = s.replace(/<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n?/g, '');
  const tags = `<link rel="alternate" hreflang="en" href="${url(path)}">`
    + `<link rel="alternate" hreflang="lv" href="${url(path, true)}">`
    + `<link rel="alternate" hreflang="x-default" href="${url(path)}">`;
  return s.replace(/(<link rel="canonical" href="[^"]*">)/, (m, a) => a + tags);
}

function faqLd(s, lang) {
  s = s.replace(/<script type="application\/ld\+json" id="faq-ld">[\s\S]*?<\/script>/g, '');
  const i = s.indexOf('id="faq"');
  if (i < 0 || / data-off(?=[\s>])/.test(s.slice(s.lastIndexOf('<', i), s.indexOf('>', i) + 1))) return s; // no FAQ, or switched off in /admin
  let j = s.indexOf('</section>', i); if (j < 0) j = s.length - 1;
  const part = s.slice(i, j);
  const qa = [...part.matchAll(/<summary data-en="([^"]*)" data-lv="([^"]*)">[\s\S]*?<\/summary><p data-en="([^"]*)" data-lv="([^"]*)">/g)].map((m) => m.slice(1));
  const k = lang === 'lv' ? 1 : 0;
  const data = { '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: lang, mainEntity:
    qa.map((q) => ({ '@type': 'Question', name: unescapeHtml(q[k]), acceptedAnswer: { '@type': 'Answer', text: unescapeHtml(q[2 + k]) } })) };
  const tag = '<script type="application/ld+json" id="faq-ld">' + repAll(dumps(data), '</', '<\\/') + '</script>';
  return rep1(s, '</head>', tag + '</head>');
}

function makeSt270(src) {
  const m = META.st270;
  let s = setMeta(src, m.en_t, m.en_d, 'st270', false);
  s = s.replace(/(<title) data-en="[^"]*" data-lv="[^"]*"/, (x, a) => `${a} data-en="${m.en_t}" data-lv="${m.lv_t}"`);
  s = repAll(s, `${SITE}/media/og-st330.jpg`, `${SITE}/media/og-st270.jpg`);
  // drop the ST330 Product from this page's structured data; keep organisation and breadcrumb
  const mm = /(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/.exec(s);
  const d = JSON.parse(mm[2]);
  d['@graph'] = d['@graph'].filter((n) => n['@type'] !== 'Product');
  for (const n of d['@graph']) if (n['@type'] === 'BreadcrumbList')
    n.itemListElement = n.itemListElement.slice(0, 1).concat([{ '@type': 'ListItem', position: 2, name: 'ST270', item: url('st270') }]);
  const start = mm.index + mm[1].length;
  s = s.slice(0, start) + dumps(d) + s.slice(start + mm[2].length);
  // ST270 tab selected in the static HTML too
  s = repAll(s, 'aria-selected="true" data-m="st330"', 'aria-selected="false" data-m="st330"');
  s = repAll(s, 'aria-selected="false" data-m="st270"', 'aria-selected="true" data-m="st270"');
  s = rep1(s, '<div class="ad-slide on" data-m="st330" role="tabpanel">', '<div class="ad-slide" data-m="st330" role="tabpanel" hidden>');
  s = rep1(s, '<div class="ad-slide" data-m="st270" role="tabpanel" hidden>', '<div class="ad-slide on" data-m="st270" role="tabpanel">');
  s = rep1(s, '<section data-for="st270" hidden id="model270"', '<section data-for="st270" id="model270"');
  s = rep1(s, 'class="buybar" data-for="st330"', 'class="buybar" data-for="st330" hidden');
  s = rep1(s, 'class="buybar" data-for="st270" hidden', 'class="buybar" data-for="st270"');
  // the visible slide's heading is the page h1
  const i = s.indexOf('<h1 class="ad-h1">'); const j = s.indexOf('</h1>', i);
  s = s.slice(0, i) + '<div class="ad-h1">' + s.slice(i + '<h1 class="ad-h1">'.length, j) + '</div>' + s.slice(j + 5);
  const old = '<div class="ad-h1"><img class="ad-wm" src="media/spark-wordmark.svg" alt="SPARK" width="333" height="43"><sup class="ad-model">ST270</sup></div>';
  const neu = '<h1 class="ad-h1"><img class="ad-wm" src="media/spark-wordmark.svg" alt="SPARK" width="333" height="43"><sup class="ad-model">ST270</sup>'
    + '<span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap" data-en=" electric yacht tender, coming soon" data-lv=" elektriskā laiva, drīzumā"> electric yacht tender, coming soon</span></h1>';
  if (!s.includes(old)) throw new Error('ST270 heading markup changed');
  s = repAll(s, old, neu);
  return '<!-- generated by tools/build_pages.py from st-series.html: do not edit -->\n' + s;
}

const ASSET = /(["'(,`\s=])(media|fonts|icons|vendor|models)\//g;
const REL = /\b(src|href)="(?!\/|https?:|#|mailto:|tel:|data:|\?|javascript:|\$|\{)([^"]+)"/g;

function makeLv(s, path) {
  const m = META[path];
  s = s.replace(/<html lang="en"/, '<html lang="lv" data-lang="lv"');
  // visible text from data-lv where the element's text is its data-en
  s = s.replace(/(<(\w+)\b[^>]*?\sdata-en="([^"]*)"[^>]*?\sdata-lv="([^"]*)"[^>]*>)([^<]*)(<\/\2>)/g,
    (x, open, tag, en, lv, text, close) => open + (text === en ? lv : text) + close);
  s = setMeta(s, m.lv_t, m.lv_d, path, true);
  s = rep1(s, '<meta property="og:type"', '<meta property="og:locale" content="lv_LV"><meta property="og:type"');
  s = s.replace(ASSET, (x, a, b) => a + '/' + b + '/');
  s = s.replace(REL, (x, a, b) => `${a}="/${b}"`);
  // links to translated pages stay in Latvian
  s = s.replace(/href="\/(st-series|st270|explore|about)(?=[#?"])/g, (x, a) => 'href="/lv/' + a);
  s = s.replace(/href="\/(?=[#?"])/g, 'href="/lv/');
  s = s.replace(/href="\/bot(?=[#?"])/g, 'href="/bot-lv');
  s = faqLd(s, 'lv');
  return `<!-- generated by tools/build_pages.py from ${PAGES[path]}: do not edit -->\n` + s;
}

// public pages only (no CRM); [en, lv] path pairs, lv null = English only
const SITEMAP = [['', 'lv/'], ['st-series', 'lv/st-series'], ['st270', 'lv/st270'], ['explore', 'lv/explore'],
  ['about', 'lv/about'], ['bot', 'bot-lv'], ['bot-faq', null], ['bot-contact', null],
  ['privacy-policy', null], ['terms-and-conditions', null]];

function sitemap(day) {
  const out = ['<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'];
  for (const [en, lv] of SITEMAP) {
    const alts = !lv ? [] : [['en', SITE + '/' + en], ['lv', SITE + '/' + lv], ['x-default', SITE + '/' + en]];
    for (const loc of [en].concat(lv ? [lv] : []))
      out.push(`  <url><loc>${SITE}/${loc}</loc><lastmod>${day}</lastmod>`
        + alts.map(([h, u]) => `<xhtml:link rel="alternate" hreflang="${h}" href="${u}"/>`).join('') + '</url>');
  }
  return out.concat(['</urlset>', '']).join('\n');
}

// read(name) returns the current text of frontend/<name>; day = 'YYYY-MM-DD'
export function build(read, day) {
  const src = {};
  for (const [p, f] of Object.entries(PAGES)) if (p !== 'st270') src[p] = read(f);
  src.about = faqLd(src.about, 'en');
  src.st270 = makeSt270(src['st-series']);
  const out = {};
  for (const [p, s0] of Object.entries(src)) {
    const s = hreflang(s0, p);
    out[PAGES[p]] = s;
    out['lv/' + PAGES[p]] = makeLv(s.startsWith('<!-- generated') ? s.slice(s.indexOf('\n') + 1) : s, p);
  }
  out['sitemap.xml'] = sitemap(day);
  return out;
}
