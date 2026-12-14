# Boat model pages

`st330.html` and `st270.html` share one template: `model.css` (look) and `model.js` (scroll story, video, 3D model). A model page holds only its own photos, texts and numbers.

## Add a model

1. Copy `frontend/st330.html` (full page) or `frontend/st270.html` (a model not yet on sale).
2. In `<head>`, change the title (`data-en`, `data-lv`), description, canonical address, social tags and the structured data.
3. Change the three parts of `<main>`, each marked with a comment:
   - **Photo story** (`.st`): one `.st-l` per screen. Keep it to two: the hero, then one photo with four short points (`.st-p`). No figures here, they belong in the technical data. Use photos at least 1400 px wide. Move the crop with `--pos`. If the text covers the boat on a phone, add a tall version with `<picture>` (see the yacht photo in `st330.html`).
     The first screen shows the SPARK wordmark with the model as a small superscript (`.mp-mark`), without "Classic".
   - **Boat specifications** (`.sx`): same layout as page 2 of the PDF offer. Four pictures (angle, side, front, back) and four tables. `--l` and `--r` are the distances in % from the picture edge to the boat, so the rulers match the hull.
   - **Close** (`.en`) or **3D stage** (`.tv`, with `data-model="models/….glb"`).
4. Add the page to the Boats menu and footer of every page, to the link list and `mark` map in `site.js`, and to `vercel.json`, `sitemap.xml` and `sw.js` (also raise `VERSION`).

Every text needs `data-en` and `data-lv`. Publish only confirmed numbers.

## Prices

38 000 € on `st330.html` is typed in. If `base` in `explore.html` changes, change it there too (page, description and structured data).
