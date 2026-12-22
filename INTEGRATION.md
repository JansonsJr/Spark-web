# Showroom ↔ CRM integration

The two repos are separate, but they are one product. The CRM (`JansonsJr/SPARK-CRM-`, Laravel, tenant `spark`) is the **only source of truth** for models, prices, colours, deckings, accessories and leads. The showroom **reads** and **sends leads**. It never edits catalog data and never keeps its own copy of prices or colours.

## Status (2026-12-22)
Enquiries: the website side is built. The forms on home, about and the configurator post to `frontend/api/lead.js`, which passes them to the CRM's `POST /api/public/v1/leads` with `Authorization: Bearer <key>`. It is off until both `CRM_URL` (the CRM tenant's https address) and `CRM_KEY` (key with scope `leads:write`, created on the CRM server) are set in Vercel and the site is redeployed; until then, the forms open the visitor's email app. The key never goes into code or the browser. Catalog and offers are not connected; the site uses its own static content.

Sent: `name`, `email`, `phone`, `interest`, `message`, `model`, `gelcoat` and `decking` (website slugs, e.g. `jurmala-white`, `light-grey`), `gelcoat_hex` (custom hull colour, `#rrggbb`), `option_codes` (website option codes), `options` (Latvian label with the website code in brackets), `configuration_url` (up to 500 characters), `locale` (`en` / `lv`), `website` (trap field). Empty fields are left out.
- A custom hull colour has no slug: `gelcoat` is left out, and the hex is in `gelcoat_hex` and `options`. A custom decking has no slug either: `decking` is left out and `softNonskidCustom` is in `options`.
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
