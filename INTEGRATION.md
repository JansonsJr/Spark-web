# Showroom ↔ CRM integration

The two repos are separate, but they are one product. The CRM (`JansonsJr/SPARK-CRM-`, Laravel, tenant `spark`) is the **only source of truth** for models, prices, colours, deckings, accessories and leads. The showroom **reads** and **sends leads**. It never edits catalog data and never keeps its own copy of prices or colours.

## Status (2026-12-22)
Enquiries: the website side is built. The forms on home, about and the configurator post to `frontend/api/lead.js`, which passes them to the CRM's `POST /api/public/v1/leads`. It is off until `CRM_URL` (the CRM tenant's https address) is set in Vercel and the site is redeployed; until then, the forms open the visitor's email app. Catalog and offers are not connected; the site uses its own static content.

v1 has no fields for these, so the website sends them as text:
- colour, decking and options: `options`, Latvian label with the website code in brackets, e.g. `Krāsa: Jūrmala White (jurmala-white)`
- configuration link and language: last lines of `message`
- the configurator form asks no name, so `name` is the email there
- consent is not sent: the forms collect none (the privacy policy relies on GDPR Art. 6(1)(b))

All enquiries reach the CRM from Vercel's servers, so its limit of 10 a minute per IP counts all visitors together.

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
