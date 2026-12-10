# SPARK — Experience page + Configurator, connected to CRM

Saved 2026-12-09. Jānis's new way of working, superseding the RAL-only isolated step.

## The change

Old way: build one small CRM piece in isolation, no browser preview, no full flow.
New way: **preview-first, full flow, step by step.**
- See a preview after every step, in the browser.
- Test the full flow, not just a table or a page.
- The Experience page (Digital Showroom) has the Configurator connected to it.
- The Configurator reads its options from the CRM — e.g. RAL colours are Catalog Cards in the CRM, not hard-coded in the Showroom.
- CRM changes are implemented step by step, and tested as we go.

## What "real solution" means

1. **Experience page** — the public Digital Showroom page for the ST330.
   Customer lands here, sees the boat, then enters the Configurator.
2. **Configurator, connected** — Steps 1–3 (Colour, Accessories, Summary) live on the Experience page / Showroom, not as an isolated Laravel page.
   It reads options from the CRM Catalog via an API / link.
3. **CRM connectors** — when a new option is added in the CRM (e.g. a new RAL colour, a new accessory), it appears in the Configurator without Code.
   That is the connector: CRM Catalog Card → Configurator option.

## Data — CRM is the source of truth

**All Showroom Configurator data is edited in the CRM. Nothing is edited in the Showroom.**
- Models, prices, accessories, packages, equipment — edited in the CRM only.
- Product photos for options — edited in the CRM only, on the Catalog Card / Product Card. Real product photos only.
- The Showroom / Configurator only reads and displays that data. It never edits it.

**Visualisation is later, with a 3D model (coming later).**
- For now: real photos / 2D visual in the Configurator, as in the Design Lab.
- Later: a 3D model visualisation of the configured boat, built on the same CRM data.
- Do NOT build the 3D model now. Do NOT invent a 3D preview, and do NOT block the Configurator waiting for it.
- When the 3D model comes, it reads the same CRM data (model + colour + accessories + packages) — no new data model, no second source.
4. **Full flow, tested end-to-end:**
   Experience page → Configurator Step 1 Colour → Step 2 Accessories → Step 3 Summary → Book a meeting → lead / customer in CRM → configuration saved → order / production order.
   If any link in that chain is missing, the flow is not done.

## Steps — one at a time, preview + test after each

### Step S — Skin on the project first
Put the Quiet Precision skin on the CRM already, before the Experience / Configurator steps, so every preview looks like SPARK.
Tokens from design-tokens.json as CSS variables (no hard-coded hex in components), theme switching Graphite / Nordic / Marine, accent / density / radius / nav controls.
Then a Skin Editor page in the CRM (Settings → Skin) to change or add variables, save presets, preview live, revert to the approved default — without Code.
Skin is separate from logic: changing a variable never changes inventory, prices, stock, permissions, or flows.
Full plan: workspace/user/spark-skin-plan.md. S1 tokens, S2 switching, S3 Skin Editor — one at a time, preview after each, commit locally only.

### Step A — Preview the Experience page + Configurator shell
- Experience page with the ST330, layout from spark-configurator-layout.md, 3 steps, fit-to-screen.
- Configurator shell: Step 1 shows the 8 RAL colours (from the CRM catalog_cards table, commit 840e6f3), Step 2 / 3 are placeholders with € —.
- **Preview:** open the Experience page in a browser, tap a colour, see the visual change.
- **Test:** build passes, tests pass, page loads, colour tap works.
- Commit locally only. Stop.

### Step B — Connect RAL colours: CRM → Configurator
- RAL colours are edited in the CRM (Catalog Cards: add / edit / archive with reason / publish / unpublish).
- The Configurator reads only published Catalog Cards.
- Add a colour in the CRM, refresh the Configurator, see it appear. Archive it, see it disappear.
- **Preview + test:** full flow for Step 1 only, in the browser.
- Commit locally only. Stop.

### Step C — Connect Accessories: CRM → Configurator
- Accessories are Catalog Cards linked to Inventory Category C Products.
- Step 2 shows max 6 cards, photo + name + price, tick to add, total updates.
- **Preview + test:** pick a colour + 1 accessory, total updates, Summary shows both.
- Commit locally only. Stop.

### Step D — Summary + saved Configuration
- Step 3: boat photo small, colour, accessories 1 line each, total, lead time [CHECK], Book a meeting.
- Saving creates a Configuration record: product + options + BOM + total.
- **Preview + test:** configure ST330 + colour + 1 accessory → Configuration saved correctly, with the right total.
- Commit locally only. Stop.

### Step E — Book a meeting → lead in CRM
- Decide the lead destination first (see open questions).
- Book a meeting creates a Customer / lead in the CRM, with the Configuration attached, source, boat interest, next step + date.
- **Preview + test:** full flow, end-to-end, from Experience page to a lead in the CRM.
- Commit locally only. Stop.

### Step F — CRM changes, step by step (in parallel with A–E, one at a time)
- Work Items library, then BOM / Norm for Manufactured Parts, then physical boats, archive, Needed list, stock movements.
- Each one: build, migrate, preview in the browser, test the flow that uses it, commit.
- No step is "done" until it is seen in the browser and the flow that uses it works.

## Rules — updated

- **Preview after every step.** No step is done without a browser preview.
- **Test the full flow.** Not just a unit test — the customer journey, from page to lead.
- **Content is editable in the CRM.** RAL, accessories, prices, lead times — add / edit / archive / publish in the CRM, no Code, no hard-coding.
- **One step at a time, one chat at a time.** Sequential, commit after each, no parallel building in the same folder, no building subchats.
- **Do NOT push without Jānis's yes.**
- **Do NOT invent** prices, lead times, availability, RAL, accessories, BOM, norms. Mark [CHECK].

## Open questions — do not guess

- Where does the Experience page / Configurator live? Showroom (Vercel) is the customer-facing home; Laravel is the CRM data source. Confirm with Oto if the Showroom is the build target.
- Catalog API: how does the Showroom read Catalog Cards from Laravel? [CHECK — no API exists yet]
- Book a meeting destination: where does the lead go? [CHECK]
- Real prices / lead times / RAL availability / colourable parts: [CHECK — Oto / Vadims / paint supplier]
- Which accessories are real, with real prices? [CHECK]

## What changes vs the old RAL plan

- Old: RAL Step 1 only, in Laravel, read-only, no edit screen, no browser preview required.
- New: RAL is Step B in a full Experience → Configurator → CRM flow, with a browser preview after every step, and an edit screen in the CRM so new colours appear in the Configurator without Code.
- The RAL commit 840e6f3 is still useful: catalog_cards table + 8 RAL + Custom as drafts. It is the data source for Step B, not the finished product.

## Update 2026-12-10: 3D + AR test viewer (Jānis' request)

Jānis asked for a 3D test viewer in the configurator now, with AR, ahead of the real ST330 model.
- Model: `frontend/models/spark270-test.glb`, converted from `SPARK-3D-Lab.html` (SPARK 270 CAD design study, **not the ST330**), welded and simplified to 3.3 MB, true scale in metres.
- Viewer: Google `<model-viewer>` 4.4.0, self-hosted in `frontend/vendor/` (Apache-2.0), loaded only when "3D View" is opened.
- AR: WebXR (Android Chrome + ARCore) and Quick Look (iPhone / iPad) show the colours chosen in the viewer; the Scene Viewer fallback on Android shows the file's default colours.
- Hull and deck are always one colour. The colour is chosen in Design (4 standard colours + custom on request) and drives the 3D model and AR. Hex values are screen approximations, not RAL.
- When the real ST330 model exists: replace the GLB (keep material names `Hull`, `Deck`, `Floor`, `Trim`, `Hardware`), and drive colours from the CRM catalog instead of the test palette.
