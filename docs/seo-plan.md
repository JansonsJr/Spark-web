# SEO and paid search plan

Volumes, click prices and rankings are not known: no SEO tool or Google Ads account was connected. Check every keyword in Google Keyword Planner before spending.

## 1. Launch on www.sparkboats.eu

Search engines are blocked on every address except `www.sparkboats.eu` (see `vercel.json`). Nothing has to be switched on launch day, and the vercel.app copy stays out of Google.

Before the domain moves:

- [ ] Privacy Policy and Terms pages exist on the new site. Footers link to `www.sparkboats.eu/privacy-policy` and `/terms-and-conditions`; both will return 404 after the move.
- [ ] Facts below are confirmed.
- [ ] Latvian texts are approved, including the new `st330.html`.

Handled already: `/about`, `/contact` and `/faq` keep their old addresses. `/boats` redirects to `/st330`, `/build-my-boat` to `/explore`.

On the day:

- [ ] Open `https://www.sparkboats.eu/` and check the response has no `X-Robots-Tag`.
- [ ] `sparkboats.eu` redirects to `www` in one step.
- [ ] Submit `https://www.sparkboats.eu/sitemap.xml` in Google Search Console and Bing Webmaster Tools.

The €38,000 price is also written in `st330.html` and in the descriptions of `index.html` and `st330.html`. Change them together with `base` in `explore.html`.

## 2. Facts to confirm

| Fact | Current site, Boats page | Current site, FAQ |
|---|---|---|
| Top speed | 20 kn | 22 kn |
| Range | 10 nm | up to 15 nm |
| Full charge | 2 h 30 min | about 3 h |

The new site uses the Boats page figures. Also confirm:

- Does 170–190 kg include the battery and charger? It decides whether the weight comparison is fair.
- "World's first electric composite jet tender": left out of the new site until there is proof.
- "ST330 Classic" is also a SUR Marine inflatable. Ask a trademark adviser before building ads on the name.

## 3. Paid keywords (Google Search)

Use exact and phrase match only. Start with groups 1 and 2; add the rest when they bring enquiries.

| Group | Keywords | Page |
|---|---|---|
| 1. Electric jet tender | [electric jet tender], "electric jet tender", [electric yacht tender], "electric tender for yacht", "electric boat tender", "electric tender price" | /st330 |
| 2. Light tender | "lightweight yacht tender", "carbon fibre tender", "carbon fiber yacht tender", "tender for davits", "lightweight tender for davits" | /st330 |
| 3. ZeroJet | "zerojet tender", "zerojet boat", "zerojet price" | /st330 |
| 4. Competitors | "highfield ejet", "ejet 330", "silent tender 400", "electric williams tender" | comparison page, not built yet |
| 5. Brand | [spark boats], "spark st330", "spark electric tender" | / |
| 6. Latvia | "elektriskā laiva", "elektrolaiva", "laiva ar elektromotoru" | Latvian page, not built yet |
| 7. SPARK BOT | "electric usv", "unmanned surface vessel manufacturer", "uncrewed surface vessel", "usv waterjet" | /bot |

- Group 4: do not put competitor names in the ad text.
- Group 7: run it as a separate campaign with its own budget, and check Google's policy on military products first.
- Very rare keywords stay inactive in Google Ads ("low search volume"). Expect this with exact model names.

### Negative keywords

"Tender" also means a public procurement bid, and "electric jet" brings toys and aircraft. Without this list much of the budget would be wasted.

- Procurement: bid, procurement, rfp, tender notice, government tender, contract, e-tender, iepirkums
- Food: chicken, recipe, beef
- Toys: rc, radio control, toy, model, kit, lego
- Other products: jet ski, surfboard, efoil, aircraft, plane, railway, locomotive, outboard, trolling motor, shower, pump
- Not buying: job, salary, course, manual, repair, spare parts, free, plans, diy
- Conflict: surmarine, sur marine, hypalon
- Group 7 only: game, warship, navy jobs

### Where and when

Start with a few yachting markets, not the whole world: choose countries you can deliver to and service. Suggested test: one Mediterranean country, the UK, and Latvia. Campaign in English except Latvia.

### Ad text (within Google's limits: headlines 30, descriptions 90 characters)

Headlines:

- Electric Jet Tender
- SPARK ST330 Classic
- Carbon Fibre Yacht Tender
- 3.35 m, Up to 6 People
- 170–190 kg Empty Weight
- 20 Knots, 100% Electric
- No Exposed Propeller
- From €38,000 Excl. VAT
- Built in the EU
- Configure Yours in 3D

Descriptions:

- 100% electric yacht tender with a carbon fibre hull and a ZeroJet waterjet. Built in EU.
- Choose hull colour, deck and accessories in 3D and see the price as you go.
- 10 nm cruise range, full charge in 2 h 30 min. Visit us in Riga or ask for an offer.

### Do not start ads yet

The enquiry form opens the visitor's email program. Anyone who does not press Send is lost, and an ad cannot be linked to an enquiry. First the form must save to the CRM, then count enquiries as conversions, with a consent banner.

Suggested stop rule: pause a keyword after 100 clicks without an enquiry.

## 4. Smart ideas, best first

1. **Form saves straight to the CRM.** Every enquiry is kept, with the page and the ad it came from. The biggest gain for both SEO and ads.
2. **Own page for each boat in stock**, generated from the CRM: photo, price, status. Google can list each boat; now they are all hidden behind one address.
3. **Davit check.** The visitor enters the davit limit and the load left on board, and sees whether the ST330 fits. Useful on its own and likely to earn links. Needs the confirmed weight.
4. **ST330 vs Highfield EJET330.** Closest rival: same length class, also ZeroJet. Only confirmed figures, with the date checked.
5. **Latvian addresses (`/lv/...`)**. Google cannot index the language switch. Generate the pages from the texts already in the code.
6. **One independent boat test.** Rivals are found through magazines, not their own sites.
7. **Links from partners:** ZeroJet, Port of Riga, Prestol Composites, marinas where the boat is shown.
8. **Answers for AI search:** short factual answers with numbers. The ST330 page and FAQ now have them. Google no longer shows FAQ boxes in results, so do not expect those.
9. **Google Business Profile** for Traleru iela 30, if visitors are received there.
10. **Own video page** for the Niedres film, with a title, description and a still.

## 5. Measure monthly

Enquiries by source, cost per enquiry, Search Console clicks for non-brand phrases, pages indexed. Rankings alone are not a goal.
