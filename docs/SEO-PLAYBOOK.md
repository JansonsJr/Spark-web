# SEO audit and build playbook (static or Vercel-hosted business site)

Use this on any small business site. Written from the nomierinies.lv work. Replace nothing in
brackets until you have the real fact from the owner.

## 0. Rules that keep it honest
- Write only facts the owner stated or the repo proves. No invented prices, client names,
  awards, years, delivery times. Private-repo details: describe features, never the client or brand
  unless the owner says so.
- No keyword volumes or rankings without data. Say "target phrase", not "popular keyword".
  Real data = Search Console (Performance > Queries) and Google Keyword Planner.
- No link-exchange networks or paid link schemes (spam-policy risk). Legitimate links only:
  client credit links (ask first), business directories, Google Business Profile, a free useful tool.
- Never promise a ranking or a date. First effects: days to weeks.
- Do not deploy, merge, or spend without the owner's yes. Report what was verified and what was not.

## 1. Audit from the repo first
Read only what matters: homepage head, headings, links, images, scripts, vercel.json.
Check: title and meta description in the HTML; h1/h2 structure; internal links (menu, footer);
alt text; canonical; Open Graph (absolute URLs); robots.txt, sitemap.xml, llms.txt; structured data;
`lang`; one page vs many pages; JS that rewrites title/description or content after load.

Known traps:
- **i18n script overwrote title/description by browser language.** Googlebot is English, so Google
  showed the English snippet. Keep the indexed language in the HTML; only change it when the visitor
  explicitly picks a language.
- `cleanUrls: true` on Vercel redirects `file.html` to `file` (308). Google verification still worked
  but keep the file.
- Block private/app pages with `<meta name="robots" content="noindex">`. Do not also Disallow them in
  robots.txt (the crawler then cannot see the noindex).
- `x-robots-tag: noindex` on *.vercel.app deployment URLs is normal; check the real domain separately.
- Pick one host (www vs non-www) with a redirect.

## 2. Fixes (small, in this order)
1. robots.txt (Allow all, Sitemap line), sitemap.xml, llms.txt (plain facts, contact, page list).
2. Title and meta description per page: service words first, brand last, in the page language.
3. canonical + og:url + absolute og:image.
4. JSON-LD: Organization/ProfessionalService (only known fields), Service per page, FAQPage whose
   questions and answers match the visible text exactly.
5. Alt text on meaningful images (decorative: empty alt).
6. noindex for apps, thank-you pages, internal tools.

## 3. Structure for buying intent
One page per service the owner can really deliver, with a keyword-bearing URL slug
(`/rezervaciju-sistema`), one h1, a first paragraph that answers the question, "what you get",
real examples with screenshots, FAQ, contact call to action.
Group in a menu with a dropdown (subsections) and repeat the same grouping in the footer, so every
page links to every other (internal link map). Do not build pages for things the owner does not sell.
Multilingual: separate URLs per language (`/en/...`, `/ru/...`), `hreflang` for every language plus
`x-default`, language buttons that link to the matching page, sitemap with `xhtml:link` alternates.
Translations are drafts: tell the owner to have them read by a native speaker.

## 4. Design and consistency
Reuse the site's own CSS/JS (copy the homepage styles into a shared file; keep effects and animations).
Same logo, same menu items, same footer on every page. Test desktop and a 390px phone viewport with
screenshots, and click-test menus. Menus must not overflow the screen on phones.

## 5. Deploy and verify
- Find the Vercel project and its production branch (Vercel MCP: list_projects, get_project).
- Commit, push, wait for the deployment state READY, then fetch the live URLs and check status 200,
  hreflang, sitemap count, images 200, no unexpected noindex. If the domain is blocked in the sandbox,
  ask the owner to allow it (update_environment) or fetch via the deployment URL.

## 6. Owner steps in Google Search Console (give as links, one per line)
1. https://search.google.com/search-console, add a URL-prefix property, verify (HTML file or meta tag).
2. Sitemaps: submit `sitemap.xml` (resubmit after adding pages).
3. URL Inspection: request indexing for the homepage and each new page (daily limit).
4. After a few days: Performance > Queries screenshot. Then pick phrases from real data.
5. Check indexing: URL Inspection on a key URL ("URL is on Google"?), later `site:domain` in Google.
Google Analytics is not needed for indexing. It is optional visitor counting; in the EU it needs consent
(see section 9).

## 7. Report format
What changed, how verified (commands/screenshots), what is blocked or unverified, one next step.
Short answers in the owner's language.

## 8. Legal and trust pages (add early)
FAQ page (FAQPage JSON-LD must match the visible text), cookie policy, terms, company details in the footer
(legal name, reg. no., address). Facts only from the owner. Say plainly that legal texts are not lawyer-reviewed.

## 9. Analytics and consent
- Cookie banner first. Load Google Tag Manager / GA only after "Accept"; "Necessary only" loads nothing.
  Withdrawing consent clears `_ga*` cookies. The cookie policy must name what loads and when.
- Verify: no request to googletagmanager before consent; Analytics Realtime shows a visit after Accept.
  Do not assume the GTM container has a published tag: ask the owner to check.
- Vercel Web Analytics: no cookies, one script line (`/_vercel/insights/script.js`), enable it in the project
  first. Mention it in the cookie policy. Simplest way to see visits; data is minutes late, not real time.
- Self-host fonts (no requests to Google Fonts).

## 10. Reality check on demand
Use Keyword Planner CSV exports (the API needs Basic access, so do not build on it). Small markets have small
volumes (e.g. "website creation" about 260 searches/month in Latvia): say so, do not promise traffic.
Niche phrases with no data are "too few searches", not zero.

## 11. Off-page matters more than jargon
A new domain with 0 clicks usually lacks links and mentions, not schema. Do: Google Business Profile,
local directories, partner links, real mentions. Do not chase buzzwords (entity stacking, OBLs, semantic
triples) or paid listicle/press tricks without a measured effect.

## 12. Two sites, one owner
Each site gets its own GA property and GTM container. Never share them, data would mix.
