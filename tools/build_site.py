"""Insert the shared top menu + footer into the SPARK pages and write the standard pages. Re-runnable."""
import re, pathlib
F = pathlib.Path(__file__).resolve().parent.parent / 'frontend'
EU = 'https://www.sparkboats.eu'

def T(en, lv, tag='span', attrs=''):
    return f'<{tag}{attrs} data-en="{en}" data-lv="{lv}">{en}</{tag}>'

SOUND = None  # filled from index.html

def header(page):
    explore = page == 'explore'
    def item(href, n, en, lv, den, dlv, key, tattr=''):
        cur = ' aria-current="page"' if key == page or (page == 'index' and key == 'experience') else ''
        title = f'<b data-en="{en}" data-lv="{lv}">{en}</b>'
        return f'<a class="mm-item" href="{href}"{cur}><span class="mm-n">{n}</span>{title}<small data-en="{den}" data-lv="{dlv}">{den}</small></a>'
    boats = (item('index.html', '01', 'Experience', 'Pieredze', 'The SPARK of silence – the full story', 'SPARK klusums – viss stāsts', 'experience')
             + item('#configurator' if explore else 'explore.html#configurator', '02', 'Build My Boat', 'Konfigurēt laivu', 'Configure your ST330 Classic', 'Konfigurējiet savu ST330 Classic', 'build', ' data-t="configure"' if explore else '')
             + item('#inventory' if explore else 'explore.html#inventory', '03', 'Available boats', 'Pieejamās laivas', 'Built and ready to deliver', 'Uzbūvētas un gatavas piegādei', 'boats', ' data-t="demoNav"' if explore else ''))
    company = (item('about.html', '01', 'About us', 'Par mums', 'Built in Riga, made for silence', 'Būvēta Rīgā, radīta klusumam', 'about')
               + item('faq.html', '02', 'FAQ', 'BUJ', 'Specs, charging, ordering', 'Specifikācija, uzlāde, pasūtīšana', 'faq')
               + item('contact.html', '03', 'Contacts', 'Kontakti', 'Sales, address, visits', 'Pārdošana, adrese, apmeklējumi', 'contact'))
    def group(key, en, lv, items, tag_en, tag_lv):
        open_cur = ' data-cur' if page in key.split() else ''
        return (f'<div class="mm"{open_cur}><button class="mm-btn" type="button" aria-expanded="false"><span data-en="{en}" data-lv="{lv}">{en}</span><i></i></button>'
                f'<div class="mm-panel"><div class="mm-in"><span class="mm-tag" data-en="{tag_en}" data-lv="{tag_lv}">{tag_en}</span><div class="mm-items">{items}</div></div></div></div>')
    botcur = ' aria-current="page"' if page == 'bot' else ''
    nav = (group('index explore', 'Boats', 'Laivas', boats, 'SPARK ST330 · Leisure', 'SPARK ST330 · Atpūta')
           + f'<a class="sh-link bot-link" href="bot.html"{botcur}><span>SPARK Bot</span><em data-en="Defence" data-lv="Aizsardzība">Defence</em></a>'
           + group('about faq contact', 'Company', 'Uzņēmums', company, 'SPARK Technologies · Riga', 'SPARK Technologies · Rīga'))
    lang_id = {'index': 'showroomLang', 'explore': 'language'}.get(page, 'siteLang')
    hidden = '<a id="experienceNav" href="index.html" hidden>Experience</a>' if explore else ''
    cta = ('<a class="sh-cta" href="mailto:sales@sparkboats.eu?subject=SPARK%20Bot%20briefing" data-en="Request briefing" data-lv="Pieteikt prezentāciju">Request briefing</a>' if page == 'bot'
           else f'<a class="sh-cta" href="{"#configurator" if explore else "explore.html#configurator"}" data-en="Build yours" data-lv="Konfigurēt">Build yours</a>')
    tools = (SOUND if page == 'index' else '') + f'<select id="{lang_id}" aria-label="Language"><option value="en">EN</option><option value="lv">LV</option></select>' + cta
    home = '#top' if page == 'index' else 'index.html'
    cls = 'sh overlay' if page == 'index' else ('sh tac' if page == 'bot' else 'sh')
    if page in ('explore', 'about', 'faq', 'contact'): cls += ' light'
    return (f'<!--sh--><div class="{cls}" role="banner"><a class="sh-logo" href="{home}" aria-label="SPARK"><img class="lg-w" src="media/spark-logo.png" alt="SPARK" width="444" height="105"><img class="lg-d" src="media/spark-logo-dark.png" alt="" width="444" height="105"></a>'
            f'<nav class="sh-nav" aria-label="Main">{nav}{hidden}</nav><div class="sh-tools">{tools}'
            f'<button class="sh-burger" type="button" aria-label="Menu" aria-expanded="false"><span></span></button></div>'
            f'<div class="sh-mob" aria-hidden="true"><div class="sh-mob-in"><div class="sh-mob-tools"></div>'
            f'<span class="mm-tag" data-en="Boats" data-lv="Laivas">Boats</span>{boats}'
            f'<span class="mm-tag" data-en="Defence" data-lv="Aizsardzība">Defence</span>{item("bot.html", "04", "SPARK Bot", "SPARK Bot", "Autonomous surface vessel", "Autonoms virsūdens kuģis", "bot")}'
            f'<span class="mm-tag" data-en="Company" data-lv="Uzņēmums">Company</span>{company}'
            f'<p class="sh-mob-foot"><a href="tel:+37129990568">+371 29 990 568</a> · <a href="mailto:sales@sparkboats.eu">sales@sparkboats.eu</a></p></div></div>'
            + tabbar(page) + '</div><!--/sh-->')

ICO = {
 'exp': '<path d="M3 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 3 2M3 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 3 2"/><circle cx="12" cy="7" r="3"/>',
 'build': '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
 'boats': '<path d="M3 14h18l-2.5 5h-13z"/><path d="M8 14V9h6l3 5"/>',
 'bot': '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
 'menu': '<path class="tb-m1" d="M4 7h16"/><path class="tb-m2" d="M4 12h16"/><path class="tb-m3" d="M4 17h16"/>'}
def tabbar(page):
    explore = page == 'explore'
    def t(href, key, en, lv, cur):
        c = ' aria-current="page"' if cur else ''
        return (f'<a class="tb-i" href="{href}" data-tb="{key}"{c}><svg viewBox="0 0 24 24" aria-hidden="true">{ICO[key]}</svg>'
                f'<span data-en="{en}" data-lv="{lv}">{en}</span></a>')
    return ('<nav class="tb" aria-label="Quick navigation">'
            + t('index.html', 'exp', 'Experience', 'Pieredze', page == 'index')
            + t('#configurator' if explore else 'explore.html#configurator', 'build', 'Build', 'Konfigurēt', False)
            + t('#inventory' if explore else 'explore.html#inventory', 'boats', 'Boats', 'Laivas', False)
            + t('bot.html', 'bot', 'SPARK Bot', 'SPARK Bot', page == 'bot')
            + '<button class="tb-i tb-menu" type="button" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICO['menu'] + '</svg>'
            + '<span data-en="Menu" data-lv="Izvēlne">Menu</span></button></nav>')

FB = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8h3V4h-3c-2.8 0-4 1.8-4 4.3V10H7v4h3v8h4v-8h3l1-4h-4V8.6c0-.4.3-.6.6-.6z"/></svg>'
IG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>'

def footer():
    li = lambda h, en, lv, ext=False: f'<li><a href="{h}"' + (' target="_blank" rel="noopener"' if ext else '') + f' data-en="{en}" data-lv="{lv}">{en}</a></li>'
    return ('<!--sf--><footer class="sf"><div class="sf-grid">'
            '<div class="sf-brand"><img src="media/spark-logo.png" alt="SPARK" width="444" height="105">'
            + T('100% electric. Super light. Jet propulsion.', '100% elektriska. Īpaši viegla. Ūdens strūklas piedziņa.', 'p') +
            f'<div class="sf-social"><a href="https://www.facebook.com/sparkboats" target="_blank" rel="noopener" aria-label="Facebook">{FB}</a>'
            f'<a href="https://www.instagram.com/spark.boats" target="_blank" rel="noopener" aria-label="Instagram">{IG}</a></div></div>'
            '<div>' + T('Boats', 'Laivas', 'h4') + '<ul>'
            + li('index.html', 'Experience', 'Pieredze') + li('explore.html#configurator', 'Build My Boat', 'Konfigurēt laivu')
            + li('explore.html#inventory', 'Available boats', 'Pieejamās laivas') + li('bot.html', 'SPARK Bot', 'SPARK Bot') + '</ul></div>'
            '<div>' + T('Company', 'Uzņēmums', 'h4') + '<ul>'
            + li('about.html', 'About us', 'Par mums') + li('faq.html', 'FAQ', 'BUJ') + li('contact.html', 'Contacts', 'Kontakti')
            + li(EU + '/terms-and-conditions', 'Terms and Conditions', 'Lietošanas noteikumi', True)
            + li(EU + '/privacy-policy', 'Privacy Policy', 'Privātuma politika', True) + '</ul></div>'
            '<div>' + T('Contacts', 'Kontakti', 'h4') + '<ul><li>SPARK Technologies LTD</li>'
            + '<li>' + T('Traleru street 30, Rīga, LV-1030, Latvia', 'Traleru iela 30, Rīga, LV-1030, Latvija') + '</li>'
            '<li><a href="tel:+37129990568">+371 29 990 568</a></li><li><a href="mailto:sales@sparkboats.eu">sales@sparkboats.eu</a></li>'
            '<li>' + T('VAT', 'PVN') + ' LV40203569474</li></ul></div></div>'
            '<div class="sf-bottom"><span>© 2026 SPARK Technologies LTD. ' + T('All rights reserved.', 'Visas tiesības aizsargātas.') + '</span>'
            '<a href="https://bot.sparkboats.eu" target="_blank" rel="noopener">bot.sparkboats.eu</a></div>'
            '<p class="sf-fund">' + T('The company received support under the “Support for Process Digitalisation” measure, financed by the Recovery Fund, from the Investment and Development Agency of Latvia.',
                                       'Uzņēmums saņēmis atbalstu pasākumā “Atbalsts procesu digitalizācijai”, ko finansē Atveseļošanas fonds, no Latvijas Investīciju un attīstības aģentūras.') + '</p>'
            '</footer><!--/sf-->')

HEAD_LINKS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet"><link rel="stylesheet" href="site.css">'
SCRIPT = '<script src="site.js" defer></script>'

def put(s, page):
    s = re.sub(r'<!--sh-->.*?<!--/sh-->', '', s, flags=re.S)
    s = re.sub(r'<!--sf-->.*?<!--/sf-->', '', s, flags=re.S)
    i = s.find('<header'); j = s.find('</header>', i) + 9
    if i >= 0: s = s[:i] + s[j:]
    else: i = s.find('<body>') + 6 if '<body>' in s else s.find('>', s.find('<body')) + 1
    s = s[:i] + header(page) + s[i:]
    k = s.rfind('</body>'); s = s[:k] + footer() + s[k:]
    s = s.replace(HEAD_LINKS, '').replace('<link rel="stylesheet" href="site.css">', '')
    if HEAD_LINKS not in s: s = s.replace('</head>', HEAD_LINKS + '</head>', 1)
    if SCRIPT not in s: k = s.rfind('</body>'); s = s[:k] + SCRIPT + s[k:]
    return s

def page(name, title_en, cls, hero, body):
    return (f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>{title_en} | SPARK</title><meta name="robots" content="noindex,nofollow"><link rel="manifest" href="manifest.webmanifest">{HEAD_LINKS}</head>'
            f'<body class="{cls}"><main>{hero}<div class="pg-main">{body}</div></main></body></html>')

def hero(eyebrow, h1, p):
    return f'<section class="pg-hero">{T(*eyebrow, "span", " class=\"eyebrow\"")}{T(*h1, "h1")}{T(*p, "p")}</section>'

def card(h, p): return f'<div class="pg-card">{T(*h, "h3")}{T(*p, "p")}</div>'
def fact(v, l): return f'<div><b>{v}</b>{T(*l)}</div>'
def qa(q, a): return f'<details>{T(*q, "summary")}{T(*a, "p")}</details>'

ABOUT = page('about', 'About us', 'pg', hero(('About us', 'Par mums'), ('Built in Riga. Made for silence.', 'Būvēta Rīgā. Radīta klusumam.'),
    ('SPARK Technologies designs and builds ultra-light, 100% electric jet boats from carbon fibre composites.', 'SPARK Technologies projektē un būvē īpaši vieglas, 100% elektriskas laivas ar ūdens strūklas piedziņu no oglekļa šķiedras kompozītiem.')),
    '<section>' + T('Who we are', 'Kas mēs esam', 'h2')
    + T('SPARK Technologies LTD is a boat builder based at the Port of Riga, Latvia. The company was founded by Oto Dzenis and develops the SPARK ST330 electric tender as well as SPARK Bot, an autonomous surface vessel platform.',
        'SPARK Technologies LTD ir laivu būvētājs Rīgas brīvostā, Latvijā. Uzņēmumu dibinājis Oto Dzenis, un tas izstrādā elektrisko tenderi SPARK ST330, kā arī SPARK Bot – autonomu virsūdens kuģu platformu.', 'p')
    + T('Our boats are manufactured in the EU using advanced carbon fibre materials. The electric jet propulsion is developed together with our partners at ZeroJet in New Zealand.',
        'Mūsu laivas tiek ražotas ES, izmantojot modernus oglekļa šķiedras materiālus. Elektrisko ūdens strūklas piedziņu izstrādājam kopā ar partneriem ZeroJet Jaunzēlandē.', 'p') + '</section>'
    + '<section>' + T('What drives us', 'Kas mūs virza', 'h2') + '<div class="pg-cards">'
    + card(('100% electric', '100% elektriska'), ('No fuel, no oil changes, zero emissions on the water.', 'Bez degvielas, bez eļļas maiņas, bez izmešiem uz ūdens.'))
    + card(('Super light', 'Īpaši viegla'), ('Carbon fibre hull: 170–190 kg empty weight, up to 450 kg load.', 'Oglekļa šķiedras korpuss: 170–190 kg pašmasa, līdz 450 kg kravnesība.'))
    + card(('Jet propulsion', 'Ūdens strūklas piedziņa'), ('ZeroJet electric jet, no exposed propeller, 360° pivoting.', 'ZeroJet elektriskā strūkla, bez atklāta propellera, griešanās 360°.'))
    + '</div></section>'
    + '<section>' + T('Talk to us', 'Sazinieties ar mums', 'h2')
    + '<a class="pg-btn" href="contact.html" data-en="Contact SPARK" data-lv="Sazināties ar SPARK">Contact SPARK</a>'
    + '<a class="pg-btn alt" href="explore.html#configurator" data-en="Build My Boat" data-lv="Konfigurēt laivu">Build My Boat</a></section>')

FAQS = [
 (('What is SPARK ST330 Classic?', 'Kas ir SPARK ST330 Classic?'), ('A 3.35 m, 100% electric jet tender with a carbon fibre hull, built for yachts, marinas and private use.', '3,35 m gara, 100% elektriska laiva ar ūdens strūklas piedziņu un oglekļa šķiedras korpusu – jahtām, ostām un privātai lietošanai.')),
 (('How fast is it?', 'Cik ātra tā ir?'), ('Maximum speed is 20 knots, powered by a 15 kW (20 hp) ZeroJet electric jet.', 'Maksimālais ātrums ir 20 mezgli, to nodrošina 15 kW (20 ZS) ZeroJet elektriskā strūkla.')),
 (('How long does charging take?', 'Cik ilgi notiek uzlāde?'), ('The 5 kWh battery charges from 20% to 80% in about 1 h 30 min, and from 0% to 100% in about 2 h 30 min. The 40 A charger needs a 16 A, 90–234 V AC outlet.', '5 kWh akumulators no 20% līdz 80% uzlādējas aptuveni 1 h 30 min, no 0% līdz 100% – aptuveni 2 h 30 min. 40 A lādētājam nepieciešama 16 A, 90–234 V maiņstrāvas kontaktligzda.')),
 (('How many people can it carry?', 'Cik cilvēku var pārvadāt?'), ('Up to 6 people, with a maximum load of 450 kg.', 'Līdz 6 cilvēkiem, maksimālā kravnesība 450 kg.')),
 (('How much does it weigh?', 'Cik tā sver?'), ('The empty weight is 170–190 kg, depending on equipment.', 'Pašmasa ir 170–190 kg atkarībā no aprīkojuma.')),
 (('Where is it built?', 'Kur to būvē?'), ('In the EU, by SPARK Technologies in Riga, Latvia, using advanced carbon fibre materials.', 'ES – SPARK Technologies Rīgā, Latvijā, izmantojot modernus oglekļa šķiedras materiālus.')),
 (('How do I order a boat?', 'Kā pasūtīt laivu?'), ('Configure your boat in Build My Boat or choose an available boat, then send an enquiry. SPARK confirms the final price, equipment and delivery.', 'Konfigurējiet laivu sadaļā “Konfigurēt laivu” vai izvēlieties pieejamu laivu un nosūtiet pieprasījumu. Galīgo cenu, aprīkojumu un piegādi apstiprina SPARK.')),
 (('Do prices include VAT and delivery?', 'Vai cenās iekļauts PVN un piegāde?'), ('No. All prices shown exclude VAT, and delivery is not included.', 'Nē. Visas norādītās cenas ir bez PVN, un piegāde nav iekļauta.')),
 (('Can I see the boat in person?', 'Vai laivu var apskatīt klātienē?'), ('Yes. Contact us to book a meeting at our base in Riga.', 'Jā. Sazinieties ar mums, lai pieteiktu tikšanos mūsu bāzē Rīgā.')),
]
FAQ = page('faq', 'FAQ', 'pg', hero(('FAQ', 'BUJ'), ('Questions and answers', 'Jautājumi un atbildes'),
    ('The essentials about SPARK electric boats. Did not find your answer? Write to sales@sparkboats.eu.', 'Svarīgākais par SPARK elektriskajām laivām. Neatradāt atbildi? Rakstiet uz sales@sparkboats.eu.')),
    '<section class="pg-faq">' + ''.join(qa(q, a) for q, a in FAQS) + '</section>'
    + '<section><a class="pg-btn" href="contact.html" data-en="Ask a question" data-lv="Uzdot jautājumu">Ask a question</a></section>')

CONTACT = page('contact', 'Contacts', 'pg', hero(('Contacts', 'Kontakti'), ('Let’s talk about your SPARK.', 'Pārrunāsim Jūsu SPARK.'),
    ('Call, write or visit us at the Port of Riga.', 'Zvaniet, rakstiet vai apmeklējiet mūs Rīgas brīvostā.')),
    '<section class="pg-contact">'
    + '<div class="pg-card">' + T('Sales', 'Pārdošana', 'h3') + '<p><a href="mailto:sales@sparkboats.eu">sales@sparkboats.eu</a><br><a href="tel:+37129990568">+371 29 990 568</a></p></div>'
    + '<div class="pg-card">' + T('Address', 'Adrese', 'h3') + '<p>' + T('Traleru street 30, Rīga, LV-1030, Latvia', 'Traleru iela 30, Rīga, LV-1030, Latvija')
    + '<br><a href="https://www.google.com/maps/search/?api=1&amp;query=Traleru+iela+30+R%C4%ABga" target="_blank" rel="noopener" data-en="Open in Maps" data-lv="Atvērt kartē">Open in Maps</a></p></div>'
    + '<div class="pg-card">' + T('Company', 'Uzņēmums', 'h3') + '<p>SPARK Technologies LTD<br>' + T('VAT', 'PVN') + ' LV40203569474</p></div>'
    + '</section><section>' + T('Follow SPARK', 'Sekojiet SPARK', 'h2')
    + '<a class="pg-btn alt" href="https://www.instagram.com/spark.boats" target="_blank" rel="noopener">Instagram</a>'
    + '<a class="pg-btn alt" href="https://www.facebook.com/sparkboats" target="_blank" rel="noopener">Facebook</a></section>')

BM = 'https://bot.sparkboats.eu/wp-content/uploads/2025/10/'  # TODO: copy into media/bot/ before going live
FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">'
def img(f, alt, cls=''):
    c = f' class="{cls}"' if cls else ''
    return f'<img src="{BM}{f}" alt="{alt}" loading="lazy"{c}>'
def lab(en, lv, tag='span', cls='tag'): return T(en, lv, tag, f' class="{cls}"')
def stat(n, u, en, lv): return f'<div class="stat" data-rv><b data-count="{n}">{n}<small>{u}</small></b>{lab(en, lv, "span", "tag")}</div>'
def bar(code, en, lv, val, unit, pct, scale):
    cnt = f' data-count="{val}"' if val.replace('.', '').isdigit() else ''
    return (f'<div class="gauge" data-rv><div class="g-head"><span class="code">{code}</span>{T(en, lv)}<b{cnt}>{val}<small>{unit}</small></b></div>'
            f'<div class="g-track"><i style="width:{pct}%"></i></div><div class="g-scale">{"".join(f"<span>{x}</span>" for x in scale)}</div></div>')
def role(n, f, h, p):
    return f'<article class="role" data-rv><span class="code">{n}</span>{img(f, h[0])}{T(*h, "h3")}{T(*p, "p")}</article>'
def row(a, b, c):
    return f'<tr><th>{T(*a)}</th><td>{T(*b)}</td><td class="ok">{T(*c)}</td></tr>'
GAL = ['augseja-bilde.webp', 'bilde-2-min-68f531296b8df.webp', 'bilde-4-min-68f5312a6c4ea.webp', 'bilde-5.webp', 'otra-bilde.webp']
BLUEPRINT = ('<svg class="bp" viewBox="0 0 480 260" aria-hidden="true" fill="none">'
    '<path class="bp-hull" d="M40 41H330C405 41 450 92 450 130C450 168 405 219 330 219H40Z"/>'
    '<path class="bp-in" d="M62 61H322C381 61 418 100 418 130C418 160 381 199 322 199H62Z"/>'
    '<path class="bp-c" d="M30 130H462"/><path class="bp-c" d="M190 30V230"/>'
    '<rect class="bp-in" x="150" y="96" width="90" height="68"/><rect class="bp-in" x="70" y="104" width="44" height="52"/>'
    '<path class="bp-d" d="M40 238H450M40 232V244M450 232V244M462 41V219M456 41H468M456 219H468"/>'
    '<text x="245" y="254">L 3350</text><text x="466" y="134" transform="rotate(90 466 134)">W 1650</text>'
    '<text x="150" y="90">PAYLOAD BAY</text><text x="70" y="98">JET</text></svg>')
BB = 'https://babcockoffer.sparkboats.eu/'  # TODO: copy into media/bot/ before going live
BOTFONT = '<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..800&display=swap" rel="stylesheet"><link rel="stylesheet" href="bot.css">'
def L(en, lv, tag='span', attrs=''): return T(en, lv, tag, attrs)
def tr2(th, td): return f'<tr><th>{L(*th)}</th><td>{td if isinstance(td, str) else L(*td)}</td></tr>'
def clip(k, en, lv, auto=False, start=0.1, pos='50% 50%'):
    a = ' data-autoplay' if auto else ''
    return (f'<button class="sb-clip" type="button" aria-label="Play clip"><video src="{BB}media/bot-{k}.mp4#t={start}" data-start="{start}" style="object-position:{pos}" muted playsinline preload="metadata"{a}></video>'
            f'<span class="play" aria-hidden="true"></span><figcaption>{L(en, lv)}</figcaption></button>')
def step(img, h, p): return f'<li><img src="{BB}{img}" alt="{h[0]}" loading="lazy">{L(*h, "h3")}{L(*p, "p")}</li>'
def sysd(a, b): return f'<div><dt>{L(*a)}</dt><dd>{L(*b)}</dd></div>'
BOT_HERO = (
    '<section class="sb-hero"><div class="sb-hero-media">'
    f'<img src="{BB}spark-bot-harbour.jpg" alt="SPARK BOT at speed off Riga" fetchpriority="high">'
    f'<video src="{BB}media/bot-1.mp4#t=5" data-start="5" muted playsinline autoplay preload="metadata" data-autoplay></video></div>'
    '<div class="sb-hero-in"><h1><span data-en="Uncrewed." data-lv="Bezpilota.">Uncrewed.</span><span data-en="Electric." data-lv="Elektrisks.">Electric.</span><span data-en="In production." data-lv="Ražošanā.">In production.</span></h1>'
    + L('SPARK BOT is a modular uncrewed surface vessel for patrol, logistics and high-risk missions, built from hull to software in Riga.', 'SPARK BOT ir modulārs bezpilota virsūdens kuģis patrulēšanai, loģistikai un augsta riska misijām, no korpusa līdz programmatūrai būvēts Rīgā.', 'p', ' class="sb-lede"')
    + '<div class="sb-actions"><a class="sb-btn" href="mailto:sales@sparkboats.eu?subject=SPARK%20BOT%20demonstration" data-en="Arrange a demonstration" data-lv="Pieteikt demonstrāciju">Arrange a demonstration</a>'
    + '<a class="sb-btn line" href="#footage" data-en="Watch the footage" data-lv="Skatīt video">Watch the footage</a></div></div>'
    + '<div class="sb-figs"><dl>'
    + '<div><dt data-en="Top speed" data-lv="Maksimālais ātrums">Top speed</dt><dd>35<small>kn</small></dd></div>'
    + '<div><dt data-en="Range, max. battery*" data-lv="Rādiuss, maks. akumulators*">Range, max. battery*</dt><dd>100<small>km</small></dd></div>'
    + '<div><dt data-en="Draught" data-lv="Iegrime">Draught</dt><dd>0.12<small>m</small></dd></div>'
    + '<div><dt data-en="Electric waterjet" data-lv="Elektriskā strūkla">Electric waterjet</dt><dd>15<small>kW</small></dd></div>'
    + '</dl></div></section>')
BOT_BODY = (
    '<section class="sb-platforms" id="platforms"><div class="sb-wrap"><div class="sb-head">' + L('Two platforms', 'Divas platformas', 'h2')
    + L('In production in Riga, with deliveries under way. Both hulls share the electric drive, remote and autonomous control modes, a real-time data link with mission management, GPS and vision-based navigation and modular payload bays.', 'Ražošanā Rīgā, piegādes notiek. Abiem korpusiem ir kopīga elektriskā piedziņa, tālvadības un autonomais režīms, reāllaika datu savienojums ar misiju vadību, GPS un redzes navigācija un modulāri kravas nodalījumi.', 'p') + '</div>'
    + f'<article class="sb-plat"><img class="sb-plat-img" src="{BB}spark-bot-harbour.jpg" alt="Transport and patrol USV" loading="lazy"><div>'
    + L('Transport and patrol USV', 'Transporta un patruļas USV', 'h3')
    + L('Autonomous patrol, surveillance and logistics on coastal and inland water. Adaptable for search and rescue, environmental monitoring and tactical missions.', 'Autonoma patrulēšana, novērošana un loģistika piekrastē un iekšējos ūdeņos. Pielāgojams meklēšanai un glābšanai, vides monitoringam un taktiskām misijām.', 'p', ' class="role"')
    + '<table class="sb-specs"><tbody>'
    + tr2(('Length × beam × height', 'Garums × platums × augstums'), '3.35 × 1.65 × 1.20 m')
    + tr2(('Draught', 'Iegrime'), '0.12–0.24 m') + tr2(('Propulsion', 'Piedziņa'), ('Electric waterjet, 15 kW', 'Elektriskā strūkla, 15 kW'))
    + tr2(('Top speed', 'Maksimālais ātrums'), ('Up to 35 kn', 'Līdz 35 mezgliem')) + tr2(('Range, max. battery', 'Rādiuss, maks. akumulators'), ('Up to 100 km*', 'Līdz 100 km*'))
    + tr2(('Control', 'Vadība'), ('Remote or autonomous', 'Tālvadība vai autonoma'))
    + '</tbody></table></div></article>'
    + f'<article class="sb-plat flip"><img class="sb-plat-img render" src="{BB}tactical-platform.png" alt="Tactical attack platform" loading="lazy"><div>'
    + L('Tactical attack platform', 'Taktiskā uzbrukuma platforma', 'h3')
    + L('For high-risk missions where speed, precision and crew safety matter. Controlled remotely, so no one has to be on board.', 'Augsta riska misijām, kur svarīgs ātrums, precizitāte un apkalpes drošība. Vadāma attālināti, tāpēc uz klāja nevienam nav jāatrodas.', 'p', ' class="role"')
    + '<table class="sb-specs"><tbody>'
    + tr2(('Length × beam × height', 'Garums × platums × augstums'), '2.7 × 1.6 × 0.7 m')
    + tr2(('Draught', 'Iegrime'), ('On request', 'Pēc pieprasījuma')) + tr2(('Propulsion', 'Piedziņa'), ('Electric', 'Elektriska'))
    + tr2(('Top speed', 'Maksimālais ātrums'), ('On request', 'Pēc pieprasījuma')) + tr2(('Range', 'Rādiuss'), ('On request', 'Pēc pieprasījuma'))
    + tr2(('Control', 'Vadība'), ('Remote, wireless or fibre-optic', 'Tālvadība, bezvadu vai optiskā šķiedra'))
    + '</tbody></table>' + L('Also: hull vacuum and pressure sensors, separate power circuits for propulsion and electronics, bronze and stainless steel marine connectors.', 'Arī: korpusa vakuuma un spiediena sensori, atsevišķas barošanas ķēdes piedziņai un elektronikai, bronzas un nerūsējošā tērauda jūras savienotāji.', 'p', ' class="sb-also"') + '</div></article>'
    + L('*Indicative. Actual range depends on speed, load and conditions on the water.', '*Indikatīvi. Faktiskais rādiuss atkarīgs no ātruma, slodzes un apstākļiem uz ūdens.', 'p', ' class="sb-fine"') + '</div></section>'
    + '<section class="sb-footage sb-dark" id="footage"><div class="sb-wrap"><div class="sb-head">' + L('On the water', 'Uz ūdens', 'h2')
    + L('Unedited clips from trials on the Daugava and the Gulf of Riga. Tap a clip to play it.', 'Nemontēti kadri no izmēģinājumiem Daugavā un Rīgas jūras līcī. Pieskarieties klipam, lai to atskaņotu.', 'p') + '</div><div class="sb-clips">'
    + clip(1, 'High-speed run', 'Ātrgaitas brauciens', True, 6, '50% 62%') + clip(4, 'Surf zone', 'Viļņu zona', False, 3.5, '50% 45%')
    + clip(5, 'Evening trial', 'Vakara izmēģinājums', False, 0.5, '50% 40%') + '</div></div></section>'
    + '<section class="sb-ops"><div class="sb-wrap"><div class="sb-head">' + L('From quay to mission', 'No krasta līdz misijai', 'h2')
    + L('Light enough to crane from a quay or a ship, controlled from a rugged station on shore or on the bridge.', 'Pietiekami viegls, lai to nolaistu ar celtni no krasta vai kuģa, un vadāms no izturīgas stacijas krastā vai uz tiltiņa.', 'p') + '</div><ol class="sb-steps">'
    + step('media/photo-1.jpg', ('Launch', 'Nolaišana'), ('Lifted into the water by quay or ship crane.', 'Nolaists ūdenī ar krasta vai kuģa celtni.'))
    + step('media/photo-4.jpg', ('Carry', 'Pārvadāšana'), ('Transported on deck to the area of operation.', 'Pārvadāts uz klāja līdz darbības zonai.'))
    + step('media/photo-8.jpg', ('Control', 'Vadība'), ('Operated from a rugged ground station with live video and telemetry, over a wireless or fibre-optic link.', 'Vadīts no izturīgas stacijas ar tiešraides video un telemetriju, pa bezvadu vai optiskās šķiedras savienojumu.'))
    + '</ol></div></section>'
    + '<section class="sb-why sb-dark"><div class="sb-wrap sb-why-in"><div class="sb-why-copy">' + L('Fewer moving parts', 'Mazāk kustīgu daļu', 'h2')
    + L('An electric waterjet has no combustion engine to service and no exposed propeller to foul. No fuel to move forward, no oil to change, no exhaust. The vessel is ready when the battery is.', 'Elektriskajai strūklai nav iekšdedzes dzinēja, ko apkopt, un nav atklāta propellera. Nav degvielas, ko piegādāt, eļļas, ko mainīt, un izplūdes. Kuģis ir gatavs, kad akumulators ir uzlādēts.', 'p') + '</div>'
    + '<table class="sb-cmp"><thead><tr><th></th><th data-en="Petrol outboard" data-lv="Benzīna motors">Petrol outboard</th><th data-en="SPARK BOT" data-lv="SPARK BOT">SPARK BOT</th></tr></thead><tbody>'
    + ''.join(f'<tr><th>{L(*a)}</th><td>{L(*b)}</td><td>{L(*c)}</td></tr>' for a, b, c in [
        (('Energy', 'Enerģija'), ('Fuel supply chain', 'Degvielas piegāde'), ('Shore power', 'Krasta elektrība')),
        (('Servicing', 'Apkope'), ('Oil, filters, plugs', 'Eļļa, filtri, sveces'), ('No engine servicing', 'Nav dzinēja apkopes')),
        (('Propulsion', 'Piedziņa'), ('Exposed propeller', 'Atklāts propelleris'), ('Enclosed waterjet', 'Slēgta strūkla')),
        (('Exhaust', 'Izplūde'), ('Yes', 'Ir'), ('None', 'Nav')),
        (('Noise', 'Troksnis'), ('Engine noise', 'Dzinēja troksnis'), ('Low', 'Zems'))])
    + '</tbody></table></div></section>'
    + f'<section class="sb-build sb-dark"><div class="sb-build-img"><img src="{BB}workshop.jpg" alt="SPARK workshop in Riga" loading="lazy"></div><div class="sb-build-copy">'
    + L('Built in Riga, tested on the Daugava', 'Būvēts Rīgā, testēts Daugavā', 'h2')
    + L('Our team makes the composite hull and deck, fits propulsion and electrical systems and integrates the software under one roof. CEO Oto Dzenis has more than 16 years in composites.', 'Mūsu komanda zem viena jumta izgatavo kompozīta korpusu un klāju, uzstāda piedziņu un elektrosistēmas un integrē programmatūru. Izpilddirektoram Oto Dzenim ir vairāk nekā 16 gadu pieredze kompozītos.', 'p')
    + f'<img class="sb-map" src="{BB}media/daugava-waterfront-map.png" alt="Waterfront site on the Daugava" loading="lazy">'
    + L('Waterfront site with direct access to the Daugava and the Gulf of Riga for trials.', 'Krasta teritorija ar tiešu piekļuvi Daugavai un Rīgas jūras līcim izmēģinājumiem.', 'p', ' class="sb-map-cap"') + '</div></section>'
    + '<section class="sb-close"><div class="sb-wrap sb-close-in"><div>' + L('See it on the water', 'Redziet to uz ūdens', 'h2')
    + L('A demonstration of the current production vessel in Riga is the practical first step. We also supply, integrate and co-develop.', 'Pašreizējā ražošanas kuģa demonstrācija Rīgā ir praktisks pirmais solis. Mēs arī piegādājam, integrējam un izstrādājam kopā.', 'p')
    + '<div class="sb-actions"><a class="sb-btn" href="mailto:sales@sparkboats.eu?subject=SPARK%20BOT%20demonstration" data-en="Arrange a demonstration" data-lv="Pieteikt demonstrāciju">Arrange a demonstration</a>'
    + '<a class="sb-btn line" href="tel:+37129990568">+371 29 990 568</a></div></div>'
    + f'<img class="sb-close-img" src="{BB}vessel.jpg" alt="SPARK BOT" loading="lazy"></div></section>')
BOT = page('bot', 'SPARK BOT', 'sbot', BOT_HERO, BOT_BODY).replace('<div class="pg-main">', '').replace('</div></main>', '</main>', 1)
BOT = BOT.replace('</head>', BOTFONT + '</head>', 1)

if __name__ == '__main__':
    idx = (F / 'index.html').read_text(encoding='utf-8')
    if '<!--sh-->' in idx:
        m = re.search(r'<button aria-pressed="false" id="sound-toggle".*?</button>', idx, re.S)
    else:
        m = re.search(r'<button aria-pressed="false" id="sound-toggle".*?</button>', idx[idx.find('<header'):], re.S)
    SOUND = m.group(0)
    (F / 'index.html').write_text(put(idx, 'index'), encoding='utf-8')
    ex = (F / 'explore.html').read_text(encoding='utf-8')
    (F / 'explore.html').write_text(put(ex, 'explore'), encoding='utf-8')
    for name, html in (('about', ABOUT), ('faq', FAQ), ('contact', CONTACT), ('bot', BOT)):
        (F / f'{name}.html').write_text(put(html, name), encoding='utf-8')
    print('ok')
