# Contributing to Oathfilter

A fan project for Broken Oath, not official data. Site texts are English; the game's own words come from its data.

## Branches
- Work on `test` (it is deployed to `/test/`). Never commit to `main` directly.
- `main` only gets a fast-forward from `test`, when the maintainer says "merge": `git push origin test:main`.
- `CHANGELOG.md` (English, player-relevant: Added / Changed / Fixed / Removed) is updated only at that merge.
- Do not touch the legal pages (Impressum, Privacy, Legal).

## Checks before every push
```
node tests/run.mjs          # engine and data logic
node tests/ui-smoke.mjs     # browser smoke tests (Playwright)
node tools/i18n.mjs check   # translations: must report 0 errors
```
The checks are not run in CI yet, so run all three yourself.

`tests/ui-smoke.mjs` needs local copies of the CDN files (the page never needs the network in the tests):
```
export OF_PLAYWRIGHT=$(npm root -g)/playwright/index.js   # Playwright module
export OF_VUE_FILE=/path/to/vue.esm-browser.prod.js        # Vue ES build
export OF_LUCIDE_FILE=/path/to/lucide.min.js               # Lucide UMD build
```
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
