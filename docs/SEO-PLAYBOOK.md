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
- Pick one host (www vs non-www) with a redirect (Vercel: redirect with `has: host` so it is harmless
  before the domain is attached).
- If the site will move to another domain later, keep canonical, og:url, sitemap and llms.txt on the
  FINAL domain from the start, and keep the temporary host noindex. Nothing ranks until the move.
- Generated pages (per-language copies, sitemap): change the generator and the source page, never the
  output. Make the sitemap a generator output so it cannot go stale.
- Never `open(path,'w')` on a file you are still reading in the same expression (it truncates first).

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

## 3b. Keywords from real data (Google Keyword Planner)
1. Ask the owner for a Keyword Planner export per language AND per target country. Check the location
   setting: the CSV does not say it. Very large volumes for generic words usually mean US/global.
2. Pick honest phrases only: what the product really is. Reject brand/competitor names, other
   products that share the words (e.g. "electric boat" = also a submarine maker, "electric jet boat"
   = also toys), and things not sold (motors, inflatables). Note volume, YoY change, seasonality.
3. Small-language markets: the "obvious" phrase may have no volume (LV: "elektriskā laiva" = 0;
   real ones were "laivas", "elektromotors", "laivas motors"). Use the real words, naturally.
4. Put phrases in: title (<=60 chars), meta description (<=155 chars, check truncation), h1/first
   paragraph, and FAQ answers. FAQ is the natural place for comparison phrases (vs outboard, vs
   inflatable/RIB) that should not be in titles. FAQPage JSON-LD must match the visible text.
5. Show the owner before/after for every title and description, plus a mock Google result picture
   (render a SERP-style HTML and screenshot it). Apply only after their OK.
6. Tell the owner honestly: FAQ rich results are shown almost only for government/health sites since
   2023; sitelinks under the main result are chosen by Google (help: clear menu, sitemap, internal
   links, unique titles); both need the real domain indexed first.

## 4. Design and consistency
Reuse the site's own CSS/JS (copy the homepage styles into a shared file; keep effects and animations).
Same logo, same menu items, same footer on every page. Test desktop and a 390px phone viewport with
screenshots, and click-test menus. Menus must not overflow the screen on phones.

## 5. Deploy and verify
- Production must contain the current live commit: base the SEO branch on it and merge any other
  approved branches before deploying; re-run the page generator after merging.
- After deploy, test real user flows on the live site in a browser (not only SEO files), because a
  merge can break features another branch added.
- Find the Vercel project and its production branch (Vercel MCP: list_projects, get_project).
- Commit, push, wait for the deployment state READY, then fetch the live URLs and check status 200,
  hreflang, sitemap count, images 200, no unexpected noindex. If the domain is blocked in the sandbox,
  ask the owner to allow it (update_environment) or fetch via the deployment URL.

## 6. Owner steps in Google Search Console (give as links, one per line)
1. https://search.google.com/search-console, add a URL-prefix property, verify (HTML file or meta tag).
2. Sitemaps: submit `sitemap.xml` (resubmit after adding pages).
3. URL Inspection: request indexing for the homepage and each new page (daily limit).
4. After a few days: Performance > Queries screenshot. Then pick phrases from real data.
5. After the domain move: ask partners, suppliers and directories for links to the real domain
   (legitimate links only, see section 0).
Google Analytics is not needed for indexing. It is optional visitor counting; in the EU it may need
consent. Check the site actually has it before assuming.

## 7. Report format
What changed, how verified (commands/screenshots), what is blocked or unverified, one next step.
Short answers in the owner's language.
