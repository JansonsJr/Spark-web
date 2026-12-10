# SPARK — Configurator Layout Proposal (`specs/configurator-layout.md`)

Saved 2026-12-09. For Jānis / SPARK Digital Showroom configurator, ST330.
Problem: the current configurator does not fit the screen — the customer has to read / scroll through details, and attention is lost.
Fix: one screen, one decision at a time, no scrolling to find the price or the next step.

Source of truth for style: Quiet Precision (approved 2026-12-09), Digital Showroom https://sparkboats.vercel.app/
Showroom palette: ink #0d1b2a, navy #1b263b, steel #415a77, mist #778da9, paper #e0e1dd, electric #438cf5, off-white #f4f4f1.
Showroom fonts: Montserrat (headings) / Roboto (body). CRM/ERP fonts are Geist / Inter — do NOT use those here, this is customer-facing.

Copy only the block below into `specs/configurator-layout.md` in the repo.

```markdown
# SPARK Configurator — Layout spec

Goal: the customer configures an ST330 in under 2 minutes, without scrolling, without reading long details, and always sees the price and the next step.

Rule: fit to screen. If it does not fit, cut it — do not make the customer scroll for it.

## Principles — why attention is lost now

- Too much text per option. A customer reads 3 lines, then stops.
- Price is hidden below the fold. No price = no reason to continue.
- Too many options at once. Colour + accessories + upgrades on one long page = decision fatigue.
- No progress. The customer does not know how many steps are left.

Fix, in one line: one decision per screen, max 6 options visible, price + CTA always visible, progress always visible.

## Desktop layout — 1440px, one viewport, no vertical scroll

Layout: 3 zones, left to right. Height = 100vh. No page scroll in the configurator itself.

```
┌──────────────────────────────────────────────────────────────┐
│ Top bar: SPARK logo | ST330 | Step 1 of 3: Colour  ●○○      │
├──────────────────────────────┬───────────────────────────────┤
│                              │                               │
│  BOAT VISUAL — 60%           │  OPTIONS — 32%                │
│  Real ST330 photo,           │  Step title: "Pick a colour"  │
│  large, changes with         │  8 RAL swatches, 2 rows x 4   │
│  colour / option selected    │  Name + price change only,    │
│                              │  no long description          │
│  Price overlay, bottom-left  │  [?] = details, only on click │
│  "From € —" / total so far   │                               │
│                              │  ─────────────────────────────│
│                              │  SUMMARY (sticky, bottom)     │
│                              │  Total: € —                   │
│                              │  [Back]  [Continue →]         │
│                              │  [Book a meeting]             │
└──────────────────────────────┴───────────────────────────────┘
```

### Desktop details

- Top bar (64px): logo left, ST330 centre, step indicator right: 1 Colour, 2 Accessories, 3 Summary. Dots + labels, not numbers only.
- Left visual (60%): one real product photo, full height, no carousel, no thumbnails. Colour change = photo / overlay changes instantly. No text over the boat except price, bottom-left, on a dark halo.
- Right options (32%, max 480px): one step only.
  - Title: 1 line, e.g. "Pick a colour"
  - Subtitle: 1 line max, e.g. "RAL 7016 Anthracite Grey — included"
  - Options: max 6 visible at once. RAL: 8 swatches, 2 rows, name appears on hover / tap only. Accessories: cards with photo, name, price — 1 line each, no paragraph.
  - Details: hidden behind a small [?] / "Details" link per option. Click opens a small panel, it does not push the layout down.
- Bottom summary (sticky, inside the right column): always visible.
  - Total price so far, large, tabular figures
  - [Back] (quiet, text only) + [Continue →] (primary, rectangular, ink)
  - On Step 3, [Continue →] becomes [Book a meeting]
- No footer, no related products, no reviews inside the configurator. Those are on the Showroom page, before the customer enters the configurator.

### Desktop steps

1. Colour — 8 RAL swatches + Custom RAL on request. One tap = visual changes.
2. Accessories — max 6 cards: carbon fibre, display, seats, trailer, cover, lighting. Each: photo, name, +€ —, tick to add. No long specs.
3. Summary — one screen: boat photo small, colour, accessories list (1 line each), total, delivery lead time [CHECK], [Book a meeting]. No re-reading, no re-selecting.

Total time target: 3 steps, under 2 minutes.

## Mobile layout — 390px, one screen per step, thumb-first

Layout: vertical, but still one decision per screen, no long scroll.

```
┌──────────────────────┐
│ SPARK | Step 1 of 3  │
│ ●○○                  │
├──────────────────────┤
│                      │
│  BOAT PHOTO — 45%    │
│  Real ST330,         │
│  colour changes      │
│  on tap              │
│                      │
├──────────────────────┤
│ Pick a colour        │
│ [swatch][swatch]     │
│ [swatch][swatch]     │
│ RAL 7016 — included  │
│                      │
├──────────────────────┤
│ Total: € —           │
│ [Continue →]         │
└──────────────────────┘
```

### Mobile details

- Top bar (56px): logo, step dots, close [×] — close returns to Showroom, does not lose the configuration (save it).
- Boat photo: top 40–45% of screen, fixed. Swatch tap changes it instantly.
- Options: bottom 45%, swipeable horizontally if more than 6, or 2-column grid, max 2 rows visible. No vertical scroll inside a step.
- Price + CTA: sticky bottom bar, always visible, thumb height 56px minimum. Total on the left, [Continue →] on the right.
- Steps: same 3 steps, swipe / tap Next, not scroll. Back is a small arrow, top-left.
- Details: tap an option once to select, tap again / tap [?] for details in a bottom sheet. Details never push the CTA off screen.
- Keyboard: never opens in the configurator, except Custom RAL / name in Step 3.

## What to cut

- Long descriptions per option — move to [?] / bottom sheet, 2 lines max.
- Spec tables inside the configurator — ST330 specs live on the Showroom page, not here.
- More than 6 options per step — group the rest under "More" or move them to Step 2.
- Price on request for everything — if there is no price, say "Included" or "On request" in 1 word, do not hide the total.
- Auto-play video inside the configurator — it steals attention and slows the page. Photo only.

## What to keep visible, always

- Boat visual
- Current step (1 of 3) + what is next
- Total price so far
- [Continue →] / [Book a meeting]

If any of those four is off screen, the layout is wrong.

## Do not

- Do not use generated images / video. Real product only.
- Do not invent prices, lead times, or RAL availability. Mark [CHECK] and confirm with Oto / production / paint supplier.
- Do not add a 4th step for "details" — details are a tap, not a step.
- Do not copy a car configurator with 20 steps. ST330 is a simple product: colour, accessories, book a meeting.

## Open questions — do not guess

- Real prices per colour / accessory? [CHECK]
- Lead time per configuration? [CHECK]
- Which RAL colours are available, and which parts can be coloured? [CHECK — see specs/catalog.md]
- Is the Configurator code in the same repo, or in the Showroom repo? Confirm before building.
- "Book a meeting" destination: where does the lead go? [CHECK — lead destination unknown]
```

## How to use it

1. Save the block above as `specs/configurator-layout.md` in the repo.
2. Show it to Oto / the team in the Design Lab first — layout decision before code.
3. In Claude Code, build it only after Catalog is done (specs/catalog.md), because the Configurator reads the Catalog.
   > Read CLAUDE.md, specs/design.md, specs/catalog.md and specs/configurator-layout.md. Build only the configurator layout, desktop + mobile, one decision per screen, price + CTA always visible. Do not change the Catalog data.
