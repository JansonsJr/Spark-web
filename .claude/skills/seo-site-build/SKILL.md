---
name: seo-site-build
description: Audit and improve SEO for a small business site (static / Vercel): robots, sitemap, llms.txt, JSON-LD, service pages per buying-intent keyword, EN/RU hreflang versions, shared menu and footer, Search Console steps. Use when the user asks for SEO, keywords, indexing, "seo audit", or to do for another site what was done for nomierinies.lv.
---

Follow `docs/SEO-PLAYBOOK.md` in this repository (read it first; do not re-derive it).

Short version:
1. Audit from the repo; check JS that rewrites title/description; do not guess live state.
2. Add robots.txt, sitemap.xml, llms.txt, canonical, JSON-LD, alt text, noindex for app pages.
3. One page per service the owner can really deliver; shared dropdown menu and footer; hreflang for
   EN/RU URLs; reuse the site's own CSS/JS.
4. Facts only from the owner or the repo. No invented prices or clients. No keyword volumes or
   ranking claims. No link-exchange schemes.
5. Push to the dev branch; deploy and merge only after the owner's yes; verify live (status 200,
   hreflang, sitemap, images). Give Search Console steps as plain links.
6. Add FAQ, cookie policy, terms, company details; GTM/GA only after consent; Vercel Web Analytics is the
   cookie-free option; self-host fonts. Check indexing with URL Inspection. Use CSV for keyword volumes,
   say when demand is small; off-page (Business Profile, directories) beats jargon. One analytics
   property per site.
7. Answer in the owner's language, short; report changed / verified / blocked.

To use in another repo, copy `.claude/skills/seo-site-build/` and `docs/SEO-PLAYBOOK.md` into it.
