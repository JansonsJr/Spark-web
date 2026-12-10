# SPARK Digital Showroom V12

Customer-facing web page (showroom, Experience page, later the Configurator). Moved out of
`JansonsJr/SPARK-CRM-` on 2026-12-10 with its history (`git subtree split --prefix=web-page`).

- Vercel root: **`frontend`** (was `web-page/frontend` in the CRM repo). Framework preset: Other, no build command, serve the static files.
- The Vercel project must be re-pointed to this repo and root before the next deploy. Preview first, promote to production only on Jānis' yes.
- `frontend/crm-entry.html` is a placeholder until the Laravel CRM host exists.

Connection to the CRM: see [INTEGRATION.md](INTEGRATION.md).
