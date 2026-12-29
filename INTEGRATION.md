# Showroom ↔ CRM integration

The two repos are separate, but they are one product. The CRM (`JansonsJr/SPARK-CRM-`, Laravel, tenant `spark`) is the **only source of truth** for models, prices, colours, deckings, accessories and leads. The showroom **reads** and **sends leads**. It never edits catalog data and never keeps its own copy of prices or colours.

## Status (2026-12-22)
Enquiries: the website side is built. The forms on home, about and the configurator post to `frontend/api/lead.js`, which passes them to the CRM's `POST /api/public/v1/leads` with `Authorization: Bearer <key>`. It is off until both `CRM_URL` (the CRM tenant's https address) and `CRM_KEY` (key with scope `leads:write`, created on the CRM server) are set in Vercel and the site is redeployed; until then, the forms open the visitor's email app. The key never goes into code or the browser. Catalog and offers are not connected; the site uses its own static content.

When the CRM is down, times out or answers 5xx/429, `api/_lib/queue.js` encrypts the enquiry and stores it in the Cloudflare Worker in `queue/` (D1, EU); the client gets `/offers/p-<40 hex>`, which says that the offer is being prepared and later goes to the CRM offer. Every 5 minutes the Worker calls `/api/lead?flush`, which sends what waits, with the same Idempotency-Key. Content is deleted once the CRM answers 201, or after 30 days; the link after 90. On only when `QUEUE_URL` is set. Without it, or if the Worker fails, the form offers the ready email. Test: `node tools/queue.test.mjs`.

Sent: `name`, `email`, `phone`, `interest`, `message`, `model`, `gelcoat` and `decking` (website slugs, e.g. `jurmala-white`, `light-grey`), `gelcoat_hex` (custom hull colour, `#rrggbb`), `deck_design` (`standard` | `custom`), `deck_colors` (`#rrggbb`: one for standard, top then bottom layer for custom), `deck_logo` (`spark` | `own`, not for standard), `option_codes` (website option codes), `options` (Latvian label with the website code in brackets), `configuration_url` (up to 500 characters), `locale` (`en` / `lv`), `website` (trap field). Empty fields are left out.
- A custom hull colour has no slug: `gelcoat` is left out, and the hex is in `gelcoat_hex` and `options`. A custom deck (`softNonskidCustom`) has no slug either: `decking` is left out, and the colours and logo are in `deck_*` and as text in `options`.
- Agreed with the CRM project 2026-12-23, not built there yet: the `deck_*` fields and the same three fields in `configuration` of the client offer (used by "Edit configuration").
- `gelcoat_hex` and `option_codes` are not in the CRM yet (checked at commit 21bad0f): it ignores them without an error. The same facts are in `options` as text.
- Answer: with a recognised key the CRM may add `offer_token` (announced, not pushed yet). The form then shows a link to `/offers/<offer_token>` under the thank-you text; without a token, only the text.
- Header `Idempotency-Key`: a hash of the enquiry, so the same enquiry sent again within a day is saved once.
- `consent` is not sent: the forms collect none (the privacy policy relies on GDPR Art. 6(1)(b)).
- The key, `gelcoat`, `decking`, `configuration_url` and `locale` need the CRM version that supports them (SPARK-CRM- commit fb8111b, not yet deployed). An older CRM would silently drop these fields, so do not switch on before it is live.

## What the CRM already holds (tables in the tenant DB)
- `boat_models`: code, name, base_price, active.
- `config_options`: group (`gelcoat` | `decking`), code (e.g. `RAL 5003`), name, hex (screen only, approximate), needs_note, sort, active.
- `model_config_options`: per model, which options are offered, extra price (0 = included), is_default.
- `model_offers` / `packages` / `stock_items` (sellable): packages and accessories with sale price.
- `customers`: name, email, phone (lead target).

## Planned contract (to build in the CRM, versioned, read-only except leads)
1. `GET /api/public/v1/catalog`: active models, each with offered colours / deckings (price, default) and sellable packages / accessories. Only data marked published (a `published` flag still to be added to `config_options` and offers). No stock, cost or internal notes.
2. `POST /api/public/v1/leads`: name, email, phone, model, chosen options, message, source = `showroom`. Creates a customer / lead in the CRM. Rate-limited, spam-protected, no auth tokens in the browser.
3. CORS limited to the showroom domain. The showroom caches the catalog briefly and shows "price on request" if the API is down.

## Rules for both sides
- Change a field name only with a new API version (`v2`); the showroom must keep working on `v1`.
- Prices, RAL availability, lead times: never typed in the showroom code. They come from the CRM, or are shown as [CHECK] / "on request".
- Secrets stay server-side (`backend/`). The static frontend holds no keys.
- When one side changes the contract, update this file in **both** repos (the CRM copy is `docs/SHOWROOM-INTEGRATION.md`).

## Open
- Where the CRM is hosted (needed for `CRM_URL`).
- Lead destination and who follows up (Oto).
- Showroom domain for CORS.

## Client offers (website side built 2026-12-22, not live)
`/offers/<token>`: 40 letters and digits, case-sensitive, made by the CRM. `api/offer.js` + `api/_lib/crm.js` read `GET {CRM_URL}/api/integration/v1/offers/{token}` with `CRM_KEY` (scopes `offers:read`, `offers:event`, `offers:configure`) on every opening. The website stores nothing. The older `/offers/<number>-<32 hex>` still opens offers stored by the website.

- **From the CRM:** number, revision, its date (`revised_at`; older CRM versions: `updated_at`), client name, lines, quantities, totals, VAT, note, valid until. **From the site:** pictures, colour names, technical data. Never the site's prices.
- `status` other than `online`, `updated`, `accepted`, `rejected` (`requested`), or `indicative: true` = "Your configuration" with an indicative total.
- Optional fields the page already understands, the CRM sends them from its next version: `locale` (`lv` | `en`; none = LV), `lines[].code` (`base`, `hull`, `deck` or a website option code; the site then names the line in the page language, otherwise the CRM's `name` is shown), `configuration.gelcoat_hex` (custom hull: 3D and pictures in that colour), `seller {name, phone, email}` (none = general SPARK contact).
- CRM 404 (JSON) = "Offer not found". Any other failure (no answer, 401, 403, 429, 5xx, wrong shape) = 503 "temporarily unavailable".
- After `valid_until` (Riga date) the page shows no price or client, unless the offer was accepted.
- "Save as PDF" prints the page itself (brandbook A4). `/offers/<token>/pdf` passes the CRM's own PDF through our server; it is not linked yet.
- **Client's answers.** The page POSTs `{event, revision, comment}` to its own address, the server passes it to `POST .../offers/{token}/events` (scope `offers:event`). `viewed`: once per version in a tab, from a visible page in a real browser; not for `/offers/<token>?preview`, so the seller's own look does not count if the CRM links there. `comment` ("Pievienot komentāru", also on a requested offer; decides nothing) and `rejected` ("Nē, paldies", comment optional, confirmed offers only; press and hold for a second, then a confirmation window, because it is final).
- `changes_requested_at` (cleared by the seller's next revision) or status `changes_requested`: the page says that the request was received; the buttons stay.
- `history[]` (optional; `kind`, `revision`, `at`, `comment`, `net`, oldest first): the block "Vēsture" / "History" under the buttons, newest first, three open, older ones folded. Kinds shown: `revised`, `configuration_updated`, `configuration_wish`, `changes_requested`, `comment`; anything else or broken is left out. A `changes_requested` within a minute after a configuration change of the same revision is that change's comment. If a `configuration_wish` also has `wish` (the codes the site sent: `gelcoat`, `gelcoat_hex`, `decking`, `option_codes`) and `change_pending_at` is set, the newest one says what the client changed against the offer on the page. The block is not in the PDF. Today and yesterday (Riga) are said in words. While the client's last change waits for SPARK (no `revised` after it), "Edit configuration" first asks whether to submit one more and shows the time of the last one.
- **The client changes the boat.** "Edit configuration" opens the configurator in the same tab with `for=<offer number>`; the offer's address stays in this tab's sessionStorage, never in the link. The last step is then "Send changes" instead of a new enquiry. The page POSTs `{event: "configuration", revision, comment, gelcoat, gelcoat_hex, decking, deck_*, option_codes, configuration_url}` to the offer's own address; the server sends `PUT .../offers/{token}/configuration` (scope `offers:configure`) and then the comment as `changes_requested` with the revision from that answer. The CRM decides: `updated` = nobody had checked the enquiry, it is replaced at the same link; `requested` = the seller's offer stays and gets the client's wish (`change_pending_at`, mentioned on the page). An accepted or declined offer has no "Edit configuration".
- Vercel logs say `CRM offer answer: <event> <status>` for every answer, without the token or client data (Hobby keeps them about an hour).
- **Code for the papers** (CRM de0935d, scope `offers:event`). The page POSTs `{event: "code", email}` -> `POST .../offers/{token}/documents-code` `{email}` -> `{sent: true, code_minutes}`; a wrong address = 422 `wrong_email` and the page says so (Jansons 2026-12-29), but never the right one. CRM versions before that answer `sent: true` for every address; the letter goes only to the address the papers were sent to. `{event: "unlock", code}` -> `POST .../documents-access` `{code}` -> `{access, expires_at}`; 422 `invalid_code` (wrong or expired), 429 `too_many_attempts` (code spent), any other 429 = request limit. Our server keeps `access` in the cookie `doc` (HttpOnly, only for this offer's address, until `expires_at`) and sends it as `X-Documents-Access` with both PDFs. Without the cookie the CRM is not asked and the page opens the code window; the CRM refuses the PDFs with 403 `code_required`.
- **The client approves the papers** (scope `offers:event`). The page POSTs `{event: "documents_approved", revision}` -> `POST .../offers/{token}/documents-approval` `{revision}` with `X-Documents-Access` -> `{ok: true, approved_at}`; 403 `code_required` (the access has ended: the cookie is deleted), 409 `stale_revision`. The offer answers `order.documents_approved_at`: null = the button (only on a device that has opened the papers with the code), a time = "Documents approved", field missing (older CRM) = nothing. Not a signature: the contract is signed separately and the page says so.
- `409 stale_revision` reloads the page and keeps the client's text. Anything not delivered is shown as not sent, with the same words ready to e-mail.
- `accepted` = the button "Vēlos pasūtīt" / "I want to order" (comment optional, confirmed offers only). Decided by Jansons 2026-12-22: a non-binding wish, only the contract binds. The page says so and never uses the word "accept". After it (or once the CRM sends an `order`) the page has no dark cover and shows the order view (layout approved by Jansons 2026-12-28): a bar with the stages (configuration confirmed, documents, advance payment, production, handover), the boat, what comes next, papers, payments. Without `order` it waits at "Documents". Optional `order`: `stage` (`documents_preparing`, `documents_sent`, `advance_paid`, `in_production`, `ready`, `delivered`; anything else is ignored), `advance`, `paid`, `remaining` (numbers, `vat_included: true`), `advance_due_at`, `advance_invoice_number`, `legal_pack_url`, `advance_invoice_url` and, from production on, `production_stage.code` (`hull_parts`, `assembly`, `handover_prep`): in production the bar shows these three instead. The last one comes with `ready`, when all production is done and the boat is in the warehouse (Jansons 2026-12-28). A delivered boat shows no remaining sum unless it is 0, because the CRM does not record the final payment. The two `_url` fields only say that the paper exists: the page links to `/offers/<token>?legal=1` and `?invoice=1`, and our server fetches `GET .../offers/{token}/legal-pack` and `/advance-invoice` (scope `offers:read`). They open only with a code from the client's e-mail (Jansons 2026-12-28), see "Code for the papers". With an `order` the answer buttons are gone even if the status is not `accepted`; a refused offer stays refused. Internal work, problems, delays and dates are not shown.
- Tests: `node tools/crm-offers.test.mjs`.

## News checkbox

`newsletter` (`true` | `false`): the visitor's own choice at "I want to receive SPARK news", never ticked in advance. Kept through the buffer. It is not `consent`, which the website never sends. A missing field = no. `newsletter_at` (only with `true`): the time our server received the tick, ISO 8601 in UTC (`2026-12-23T12:36:00+00:00`), unchanged when the buffer delivers later. It is left out of the `Idempotency-Key`, so a repeated enquiry is still the same one.

## Confirmation after an enquiry

- `"emailed": true` in the CRM's 201 answer: the form adds that the letter was also sent to the client's email. Absent = nothing is said.
- `model` = `ST270` (all three forms send it): the visitor sees that they are in the queue for information, planned from June 2027 (`frontend/site.js`). No offer link is shown, even when the CRM returns a token.
