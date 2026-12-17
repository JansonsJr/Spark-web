#!/usr/bin/env python3
"""Generate derived pages from the English sources in frontend/.

Run after editing index, st-series, explore or about:
    python3 tools/build_pages.py
It writes:
  frontend/st270.html            ST270 page (copy of st-series.html with ST270 meta and default tab)
  frontend/lv/*.html             Latvian pages (text from data-lv, LV meta, absolute asset paths)
  frontend/sitemap.xml           all public pages, EN/LV pairs with hreflang alternates
and keeps FAQ structured data and hreflang links in the English pages up to date.
Do not edit generated files by hand.
"""
import html, json, os, re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'frontend')
SITE = 'https://www.sparkboats.eu'

def rd(n): return open(os.path.join(ROOT, n), encoding='utf-8').read()
def wr(n, s):
    p = os.path.join(ROOT, n); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(s)

# path (no .html) -> EN/LV title and description
META = {
 '': dict(en_t=None, lv_t='Laivas ar elektromotoru, ražotas Latvijā | SPARK Boats',
          lv_d='Vieglas laivas ar elektromotoru un ūdensstrūklu, oglekļa un stikla šķiedras korpuss. Ražotas Rīgā. 20 mezgli, līdz 6 cilvēkiem. ST330 no 38 000 € bez PVN.'),
 'st-series': dict(lv_t='SPARK ST330 laiva ar elektromotoru: cena un specifikācija',
          lv_d='ST330: 3,35 m motorlaiva ar 15 kW laivas elektromotoru un ūdensstrūklu. Oglekļa un stikla šķiedras korpuss, 20 mezgli. Ražota Latvijā. No 38 000 € bez PVN.'),
 'st270': dict(en_t='SPARK ST270 Small Electric Jet Boat and Tender: Coming Soon',
          en_d='SPARK ST270: a small motorised boat and electric dinghy with a jet drive, made in Latvia, EU. Coming soon. See the 3D design and join the waitlist.',
          lv_t='SPARK ST270 laiva ar elektromotoru: drīzumā',
          lv_d='SPARK ST270: mazāka laiva ar elektromotoru un ūdensstrūklu, ražota Latvijā. Drīzumā. Apskatiet 3D modeli un piesakieties gaidīšanas sarakstam.'),
 'explore': dict(lv_t='Pirkt elektrisko laivu: SPARK ST330 konfigurators un cena',
          lv_d='Izvēlieties laivas korpusa un klāja krāsas un aprīkojumu un uzreiz redziet cenu. Vai izvēlieties SPARK laivu, kas gatava piegādei.'),
 'about': dict(lv_t='Par SPARK Boats | Laivu ražotājs Rīgā',
          lv_d='Mēs projektējam un būvējam vieglas elektriskās laivas no oglekļa un stikla šķiedras Rīgas ostā. Kontakti un biežāk uzdotie jautājumi.'),
}
PAGES = {'': 'index.html', 'st-series': 'st-series.html', 'st270': 'st270.html', 'explore': 'explore.html', 'about': 'about.html'}

def url(path, lv=False): return SITE + ('/lv' if lv else '') + '/' + path

def set_meta(s, title, desc, path, lv):
    s = re.sub(r'(<title[^>]*>)[^<]*(</title>)', lambda m: m.group(1) + title + m.group(2), s, count=1)
    s = re.sub(r'(<meta property="og:title" content=")[^"]*"', lambda m: m.group(1) + title + '"', s)
    s = re.sub(r'(<meta (?:name="description"|property="og:description") content=")[^"]*"', lambda m: m.group(1) + desc + '"', s)
    s = re.sub(r'(<link rel="canonical" href=")[^"]*"', lambda m: m.group(1) + url(path, lv) + '"', s)
    s = re.sub(r'(<meta property="og:url" content=")[^"]*"', lambda m: m.group(1) + url(path, lv) + '"', s)
    return s

def hreflang(s, path):
    s = re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n?', '', s)
    tags = (f'<link rel="alternate" hreflang="en" href="{url(path)}">'
            f'<link rel="alternate" hreflang="lv" href="{url(path, True)}">'
            f'<link rel="alternate" hreflang="x-default" href="{url(path)}">')
    return re.sub(r'(<link rel="canonical" href="[^"]*">)', lambda m: m.group(1) + tags, s, count=1)

def faq_ld(s, lang):
    s = re.sub(r'<script type="application/ld\+json" id="faq-ld">.*?</script>', '', s, flags=re.S)
    i = s.find('id="faq"')
    if i < 0: return s
    part = s[i:s.find('</section>', i)]
    qa = re.findall(r'<summary data-en="([^"]*)" data-lv="([^"]*)">.*?</summary><p data-en="([^"]*)" data-lv="([^"]*)">', part, re.S)
    k = 1 if lang == 'lv' else 0
    data = {'@context': 'https://schema.org', '@type': 'FAQPage', 'inLanguage': lang, 'mainEntity': [
        {'@type': 'Question', 'name': html.unescape(q[k]), 'acceptedAnswer': {'@type': 'Answer', 'text': html.unescape(q[2 + k])}} for q in qa]}
    tag = '<script type="application/ld+json" id="faq-ld">' + json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + '</script>'
    return s.replace('</head>', tag + '</head>', 1)

def make_st270(src):
    m = META['st270']
    s = set_meta(src, m['en_t'], m['en_d'], 'st270', False)
    s = re.sub(r'(<title) data-en="[^"]*" data-lv="[^"]*"', lambda x: f'{x.group(1)} data-en="{m["en_t"]}" data-lv="{m["lv_t"]}"', s, count=1)
    s = s.replace(f'{SITE}/media/og-st330.jpg', f'{SITE}/media/og-st270.jpg')
    # drop the ST330 Product from this page's structured data; keep organisation and breadcrumb
    mm = re.search(r'(<script type="application/ld\+json">)(.*?)(</script>)', s, re.S)
    d = json.loads(mm.group(2))
    d['@graph'] = [n for n in d['@graph'] if n.get('@type') != 'Product']
    for n in d['@graph']:
        if n.get('@type') == 'BreadcrumbList':
            n['itemListElement'] = n['itemListElement'][:1] + [{'@type': 'ListItem', 'position': 2, 'name': 'ST270', 'item': url('st270')}]
    s = s[:mm.start(2)] + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + s[mm.end(2):]
    # ST270 tab selected in the static HTML too
    s = s.replace('aria-selected="true" data-m="st330"', 'aria-selected="false" data-m="st330"').replace('aria-selected="false" data-m="st270"', 'aria-selected="true" data-m="st270"')
    s = s.replace('<div class="ad-slide on" data-m="st330" role="tabpanel">', '<div class="ad-slide" data-m="st330" role="tabpanel" hidden>', 1)
    s = s.replace('<div class="ad-slide" data-m="st270" role="tabpanel" hidden>', '<div class="ad-slide on" data-m="st270" role="tabpanel">', 1)
    s = s.replace('<section data-for="st270" hidden id="model270"', '<section data-for="st270" id="model270"', 1)
    s = s.replace('class="buybar" data-for="st330"', 'class="buybar" data-for="st330" hidden', 1).replace('class="buybar" data-for="st270" hidden', 'class="buybar" data-for="st270"', 1)
    # the visible slide's heading is the page h1
    i = s.find('<h1 class="ad-h1">'); j = s.find('</h1>', i)
    s = s[:i] + '<div class="ad-h1">' + s[i + len('<h1 class="ad-h1">'):j] + '</div>' + s[j + 5:]
    old = '<div class="ad-h1"><img class="ad-wm" src="media/spark-wordmark.svg" alt="SPARK" width="333" height="43"><sup class="ad-model">ST270</sup></div>'
    new = ('<h1 class="ad-h1"><img class="ad-wm" src="media/spark-wordmark.svg" alt="SPARK" width="333" height="43"><sup class="ad-model">ST270</sup>'
           '<span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap" data-en=" electric yacht tender, coming soon" data-lv=" elektriskā laiva, drīzumā"> electric yacht tender, coming soon</span></h1>')
    assert old in s, 'ST270 heading markup changed'
    s = s.replace(old, new)
    return '<!-- generated by tools/build_pages.py from st-series.html: do not edit -->\n' + s

ASSET = re.compile(r'''(["'(,`\s=])(media|fonts|icons|vendor|models)/''')
REL = re.compile(r'''\b(src|href)="(?!/|https?:|#|mailto:|tel:|data:|\?|javascript:|\$|\{)([^"]+)"''')

def make_lv(s, path):
    m = META[path]
    s = re.sub(r'<html lang="en"', '<html lang="lv" data-lang="lv"', s, count=1)
    # visible text from data-lv where the element's text is its data-en
    s = re.sub(r'(<(\w+)\b[^>]*?\sdata-en="([^"]*)"[^>]*?\sdata-lv="([^"]*)"[^>]*>)([^<]*)(</\2>)',
               lambda x: x.group(1) + (x.group(4) if x.group(5) == x.group(3) else x.group(5)) + x.group(6), s)
    s = set_meta(s, m['lv_t'], m['lv_d'], path, True)
    s = s.replace('<meta property="og:type"', '<meta property="og:locale" content="lv_LV"><meta property="og:type"', 1)
    s = ASSET.sub(lambda x: x.group(1) + '/' + x.group(2) + '/', s)
    s = REL.sub(lambda x: f'{x.group(1)}="/{x.group(2)}"', s)
    # links to translated pages stay in Latvian
    s = re.sub(r'href="/(st-series|st270|explore|about)(?=[#?"])', r'href="/lv/\1', s)
    s = re.sub(r'href="/(?=[#?"])', 'href="/lv/', s)
    s = re.sub(r'href="/bot(?=[#?"])', 'href="/bot-lv', s)
    s = faq_ld(s, 'lv')
    return f'<!-- generated by tools/build_pages.py from {PAGES[path]}: do not edit -->\n' + s

# public pages only (no CRM); (en, lv) path pairs, lv None = English only
SITEMAP = [('', 'lv/'), ('st-series', 'lv/st-series'), ('st270', 'lv/st270'), ('explore', 'lv/explore'),
           ('about', 'lv/about'), ('bot', 'bot-lv'), ('bot-faq', None), ('bot-contact', None),
           ('privacy-policy', None), ('terms-and-conditions', None)]

def sitemap():
    import datetime
    day = datetime.date.today().isoformat()
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for en, lv in SITEMAP:
        alts = [] if not lv else [('en', SITE + '/' + en), ('lv', SITE + '/' + lv), ('x-default', SITE + '/' + en)]
        for loc in [en] + ([lv] if lv else []):
            out.append(f'  <url><loc>{SITE}/{loc}</loc><lastmod>{day}</lastmod>'
                       + ''.join(f'<xhtml:link rel="alternate" hreflang="{h}" href="{u}"/>' for h, u in alts) + '</url>')
    wr('sitemap.xml', '\n'.join(out + ['</urlset>', '']))

def main():
    src = {p: rd(f) for p, f in PAGES.items() if p != 'st270'}
    src['about'] = faq_ld(src['about'], 'en')
    src['st270'] = make_st270(src['st-series'])
    for p, s in src.items():
        s = hreflang(s, p)
        wr(PAGES[p], s)
        wr('lv/' + PAGES[p], make_lv(s.split('\n', 1)[1] if s.startswith('<!-- generated') else s, p))
    sitemap()
    print('ok:', ', '.join(PAGES.values()), '+ lv/ + sitemap.xml')

if __name__ == '__main__':
    main()
