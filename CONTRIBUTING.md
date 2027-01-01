# Contributing to Oathfilter

A fan project for Broken Oath, not official data. Site texts are English; the game's own words come from its data.

## Branches
- Work on `test` (it is deployed to `/test/`). Never commit to `main` directly.
- `main` only gets a fast-forward from `test`, when the maintainer says "merge": `git push origin test:main`.
- `CHANGELOG.md` (English, player-relevant: Added / Changed / Fixed / Removed) is updated only at that merge.
- Do not touch the legal pages (Impressum, Privacy, Legal).

## Checks before every push
One command runs them all (plus lint, secret scan, dead-code and HTML hints) and prints a short summary:
```
node tools/qa.mjs           # --fast skips the browser test; full report: tools/.qa/report.md
```
The single checks:
```
node tests/run.mjs          # engine and data logic
node tests/bz-measure.mjs   # build import measurement over all fixtures (SEED=, N=); run.mjs runs a small seeded version of it
node tests/ui-smoke.mjs     # browser smoke tests (Playwright)
node tools/i18n.mjs check   # translations: must report 0 errors
```
CI runs only the logic tests and the translation check, so run the rest yourself.

Optional: `node tools/sim-bench.mjs` (drop benchmark: how many drops a filter shows or highlights; options in the file header, e.g. `--n 100000 --workers 4`).

`tests/ui-smoke.mjs` needs Playwright (outside the repo). The libraries are self-hosted in `vendor/` (Vue, Lucide, Sortable, Tailwind browser build, tesseract.js main script; exact version in each file name), so the tests need no network:
```
export OF_PLAYWRIGHT=$(npm root -g)/playwright/index.js   # Playwright module
# optional: OF_VUE_FILE / OF_LUCIDE_FILE use other copies of Vue / Lucide instead of vendor/
```
To update a library: `npm pack <pkg>@<version>`, copy the file named in the table below into `vendor/` under the new versioned name, change the reference in `index.html` / `js/config.js`, run the checks.
Sources: Vue `dist/vue.esm-browser.prod.js`, Lucide `dist/umd/lucide.min.js`, Sortable `Sortable.min.js`, Tailwind `@tailwindcss/browser` `dist/index.global.js`, tesseract.js `dist/tesseract.min.js`. (tesseract still loads its worker, wasm core and language data from jsDelivr at first OCR use.)
Run it with `timeout 115` if your shell has a time limit. A single flaky failure under load is possible: run it again before digging.

## Rules the code must keep
- `BOFILTER` export stays game-compatible: no filter, rule or author names in the in-game code (names live in `localStorage` and share data only).
- Limit of 200 rules and the per-rule limits of patch 87. Mark unconfirmed game or format details as such (see "Real vs. guessed" in the Guide).
- The page never calls `api.playbrokenoath.com` at runtime. Game data is built in. Data refresh: `version.json` first, ETag / `If-None-Match`, ladder at most every 15 min, builds and meta at most hourly, `game-data` only for a new `game_data.patch`.
- Credit "Data: Broken Oath public API" and "A fan project, not official data" stay on the page.
- UI: Vue, Tailwind and Lucide only; respect `css/theme.css` and `css/fonts.css`.

## Translations (`lang/*.json`)
- Page texts are keys in `ui3`: the English text is the key, the value is the translation. Thai (`th`) stays English. Guide, About and help texts stay English.
- New or changed English text → new key in every language:
  1. `node tools/i18n.mjs todo` lists missing keys with glossary hints (the game's own words).
  2. Translate whole sentences (DeepL is fine; it has no game context, so check game terms against the glossary). Keep `{n}`-style placeholders.
  3. `node tools/i18n.mjs apply file.json` with `{"de": {"English text": "Deutsch"}, ...}`.
  4. `node tools/i18n.mjs check` → 0 errors.
- `node tools/i18n.mjs harvest --lang de` lists visible English text that has no translation yet.
- `node tools/i18n.mjs unused` lists `ui3` keys whose text is nowhere in `js/`, `index.html` or `data/` (candidates only: text built at runtime from pieces is reported too; check before deleting).
- `index.html` carries a Content-Security-Policy meta. A new host (script, font, API) must be added there on purpose; `tests/run.mjs` lists the allowed hosts. `tests/ui-smoke.mjs` fails on CSP violations (they appear as console errors).
- No new static `style="…"` in markup: use a class in `css/theme.css` (the `u-*` utilities at its end are generated from the old inline styles). Inline `style` stays only for dynamic custom properties (`--c`, `--hc`) and properties a script also sets.
