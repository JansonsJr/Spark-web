---
name: seo-site-build
description: Audit and improve SEO for a small business site (static / Vercel): robots, sitemap, llms.txt, JSON-LD, service pages per buying-intent keyword, EN/RU hreflang versions, shared menu and footer, Search Console steps. Use when the user asks for SEO, keywords, indexing, "seo audit", or to do for another site what was done for nomierinies.lv.
---

Follow `docs/SEO-PLAYBOOK.md` in this repository (read it first; do not re-derive it).

Short version:
1. Audit from the repo; check JS that rewrites title/description; do not guess live state.
2. Add robots.txt, sitemap.xml, llms.txt, canonical, JSON-LD, alt text, noindex for app pages.
3. One page per service the owner can really deliver; shared dropdown menu and footer; hreflang for every
   language URL; reuse the site's own CSS/JS.
4. Keywords: from the owner's Keyword Planner export per language and country (check location);
   honest phrases only; titles <=60, descriptions <=155; comparison phrases go in FAQ; show
   before/after plus a mock Google result, apply after OK.
5. Facts only from the owner or the repo. No invented prices or clients. No keyword volumes (unless from the owner's data) or
   ranking claims. No link-exchange schemes.
6. Push to the dev branch; deploy and merge only after the owner's yes; verify live (status 200,
   hreflang, sitemap, images). Give Search Console steps as plain links.
7. Answer in the owner's language, short; report changed / verified / blocked.

To use in another repo, copy `.claude/skills/seo-site-build/` and `docs/SEO-PLAYBOOK.md` into it.
