#!/usr/bin/env python3
"""Regenerate frontend/bot-lv.html (Latvian, server-rendered text) from frontend/bot.html.
Run after every edit of bot.html:  python3 tools/build_bot_lv.py"""
import re, pathlib
f = pathlib.Path(__file__).resolve().parent.parent / 'frontend'
s = (f / 'bot.html').read_text(encoding='utf-8')
EN = 'https://www.sparkboats.eu/bot'
DESC = ('SPARK BOT ir pilnībā elektrisks, modulārs bezpilota virsūdens kuģis (USV) ar ūdensstrūklas piedziņu '
        'patrulēšanai, loģistikai un augsta riska misijām. Būvēts Rīgā.')
# visible text: <x data-en="A" data-lv="B">A</x>  ->  ...>B</x>
s, n = re.subn(r'(data-en="([^"]*)" data-lv="([^"]*)"[^>]*>)\2<', lambda m: m.group(1) + m.group(3) + '<', s)
title = re.search(r'<title[^>]*>([^<]*)</title>', s).group(1)
s = s.replace('<html lang="en">', '<html lang="lv" data-lang="lv">', 1)
s = re.sub(r'(<meta name="description" content=")[^"]*', r'\1' + DESC, s, count=1)
s = re.sub(r'(<meta property="og:description" content=")[^"]*', r'\1' + DESC, s, count=1)
s = re.sub(r'(<meta property="og:title" content=")[^"]*', r'\1' + title, s, count=1)
s = s.replace(f'<link rel="canonical" href="{EN}">', f'<link rel="canonical" href="{EN}-lv">', 1)
s = s.replace(f'<meta property="og:url" content="{EN}">', f'<meta property="og:url" content="{EN}-lv">', 1)
s = s.replace(f'"name":"SPARK BOT","item":"{EN}"', f'"name":"SPARK BOT","item":"{EN}-lv"', 1)
s = re.sub(r'<!-- After editing this file run:.*?-->', '<!-- GENERATED from bot.html by tools/build_bot_lv.py. Do not edit. -->', s, count=1)
(f / 'bot-lv.html').write_text(s, encoding='utf-8')
print('bot-lv.html written,', n, 'texts translated')
