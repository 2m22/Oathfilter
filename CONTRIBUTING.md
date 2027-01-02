# Contributing to Oathfilter

A fan project for Broken Oath, not official data. Site texts are English; the game's own words come from its data.

## Branches
- Work on `test` (it is deployed to `/test/`). Never commit to `main` directly.
- `main` only gets a fast-forward from `test`, when the maintainer says "merge": `git push origin test:main`.
- Push `test` first, wait until `/test/version.json` shows it, then push `main`. The other way round, or both within seconds, with the same commit, `/test/` stayed on the old build and the live check failed (cause not proven, a re-run did not help; a new commit on `test` is the way out).
- The game has a new filter field or item type: add it to `js/rule-format.js` and an example to `tests/logic-new-field.mjs`. That test then names every place that does not know it yet.
- `CHANGELOG.md` (English, player-relevant: Added / Changed / Fixed / Removed) is updated only at that merge.
- Do not touch the legal pages (Impressum, Privacy, Legal).

## Checks before every push
One command runs them all (plus lint, secret scan, dead-code and HTML hints) and prints a short summary:
```
node tools/qa.mjs           # --fast skips the browser checks; full report: tools/.qa/report.md
```
The single checks:
```
node tests/run.mjs          # engine and data logic, all topics
node tests/run.mjs codes    # one or more topics (tests/logic-codes.mjs)
node tests/bz-measure.mjs   # build import measurement over all fixtures (SEED=, N=); logic-build-measure.mjs runs a small seeded version of it
node tests/ui-smoke.mjs     # browser tests, all areas (Playwright)
node tests/ui-smoke.mjs entries   # one or more areas (tests/smoke-entries.mjs: sign-in, share, module, build links, import)
node tests/visual.mjs       # does any view look different from its approved look? (Playwright)
node tests/walk.mjs         # one walk through every area of the published test page, with the real services (workflow "Walk through the test page")
node tools/i18n.mjs check   # translations: must report 0 errors
npx -p typescript@5.9.3 tsc -p tools/tsconfig.logic.json   # types of the filter logic, and that it never touches the page (only a check, nothing is built)
npx -p typescript@5.9.3 tsc -p tools/tsconfig.page.json    # page files: names, imports and calls that do not exist
node tests/speed.mjs        # time limit of the rule check; only in qa.mjs, because a busy GitHub runner must not stop a release or a patch
```
CI runs the logic tests, both type checks, the translation check, the browser test and the visual check before every deploy; the rest only runs here.

### When the filters decide differently (`tests/logic-decisions.mjs`)
It asks the filter logic a fixed set of questions (Quick Setup with every pick, every pair of picks and every option, builds, modules, rule check, example drops) and compares the answers with `tests/fixtures/decisions/approved.txt`, one readable line each. It says "changed", not "wrong", and stops every deploy.
- Not wanted: fix the code.
- Wanted: `node tests/logic-decisions.mjs --accept`, read `git diff tests/fixtures/decisions/approved.txt`, commit it together with the change.
- It runs on pinned game data, so a patch never changes a line. Only when `data/easy-mode.json` names lines the pinned data does not know, or the layout of `data/game.json` changed: `--pin`, in a commit of its own.
- Before a merge, `git diff origin/main test -- tests/fixtures/decisions/approved.txt` shows every changed decision that goes live.

`tests/fixtures/old-saves.json` holds what older versions saved in the browser. `tests/logic-old-saves.mjs` opens all of it: code, names and choices must survive. Never edit an entry there.

### When the visual check reports a change
It compares every view with its approved look and stops the deploy on a difference. Before / after / diff pictures: `tools/.qa/visual/index.html`, in CI the artifact `visual-check`.
- Not wanted: fix the code.
- Wanted: `node tests/visual.mjs --accept "why"` and commit the new line in `tests/visual-approved.md` together with the change. No pictures are stored.
- Before a merge, `git diff origin/main test -- tests/visual-approved.md` lists every approved change of the look that goes live.
- A new view gets one line in `VIEWS` in `tests/visual.mjs`.

Optional: `node tools/sim-bench.mjs` (drop benchmark: how many drops a filter shows or highlights; options in the file header, e.g. `--n 100000 --workers 4`).

`tests/ui-smoke.mjs` needs Playwright (outside the repo). The libraries are self-hosted in `vendor/` (Vue, Sortable, tesseract.js main script; exact version in each file name), so the tests need no network:
```
export OF_PLAYWRIGHT=$(npm root -g)/playwright/index.js   # Playwright module
# optional: OF_VUE_FILE uses another copy of Vue instead of vendor/
```
To update a library: `npm pack <pkg>@<version>`, copy the file named in the table below into `vendor/` under the new versioned name, change the reference in `index.html` / `js/config.js`, run the checks.
`node tools/vendor-check.mjs` compares the files with npm and asks for known security holes (weekly on GitHub).
Sources: Vue `dist/vue.runtime.esm-browser.prod.js` (without the template compiler), Sortable `Sortable.min.js`, tesseract.js `dist/tesseract.min.js`. (tesseract still loads its worker, wasm core and language data from jsDelivr at first OCR use.)
Run it with `timeout 115` if your shell has a time limit. A single flaky failure under load is possible: run it again before digging.

## Where the code lives
One file, one job. A change should touch one of them; two people can work on two files at the same time.
- **Filter logic**, no page access (the type check fails on `document`, `window` or `localStorage`; types are JSDoc comments, a new logic file goes into `tools/tsconfig.logic.json`): `js/filter-engine.js` is its front door (format, matching, presets, Quick Setup, build import). `modules.js`, `ergo.js`, `rule-probe.js` build on it. The page and the tests use the same files.
- **Shared by all page parts**: `dom.js` (find, escape, icons, toast), `page-state.js` (state, Vue, the rule being edited), `page-flow.js` (redraw and save after a change, switch pages), `history.js` (undo, saving), `rule-text.js` and `rule-look.js` (a rule in words / on the ground).
- **Module cards**: `module-ui.js` (state, add and undo, focus), `module-cards.js` (what the cards show, search), `module-own.js` (the player's own modules), `module-look.js` (colours, icons), `caution-ui.js` (the Sell warning).
- **Page parts**: every `js/*-ui.js` is one area of the page. Code that runs at the start sits in its `init…()` function, and `js/app.js` calls these in a fixed order. Page parts import each other, so at the top level of such a file only define things, never call another part.
- **Phones**: `css/phone.css` only, loaded with a media query (the same one as `PHONE` / `isPhone()` in `js/dom.js`). A PC never gets it. `tests/smoke-phone.mjs` checks that no view is wider than the screen, also with long words (German, Russian). A new view or button row: run `node tests/ui-smoke.mjs phone`.
- **When the page cannot start**: `rescue.js`, a plain script that imports nothing. Keep it that way: it has to run when everything else fails.
- **Player account**: `account.js` (what the clicks do), `account-store.js` (session, requests), `account-sync.js` ("same filter on every device", no page access), `account-view.js` (the window), `account-data.js` (pure helpers). `tests/logic-account.mjs` plays several devices against one account.
- New, renamed or removed file in `js/`: run `node tools/importmap.mjs`. It writes the import map and the preload list in `index.html`. Merge conflict there: take either side, run it again.
- Size limits for downloads and single files: `tests/logic-size.mjs`.

## Rules the code must keep
- `BOFILTER` export stays game-compatible: no filter, rule or author names in the in-game code (names live in `localStorage` and share data only).
- Limit of 200 rules and the per-rule limits of patch 87. Mark unconfirmed game or format details as such (see "Real vs. guessed" in the Guide).
- The page never calls `api.playbrokenoath.com` at runtime. Game data is built in. Data refresh: `version.json` first, ETag / `If-None-Match`, ladder at most every 15 min, builds and meta at most hourly, `game-data` only for a new `game_data.patch`.
- Credit "Data: Broken Oath public API" and "A fan project, not official data" stay on the page.
- UI: Vue only, no runtime CSS or icon library (both slowed every click). Icons: copy the Lucide shape into `LI` in `js/dom.js`; respect `css/theme.css` and `css/fonts.css`.

## Game data of a new patch
`.github/workflows/patch-update.yml` looks at the public API every hour. New data has its own lane, built on `main`, so it never waits for unfinished work on `test`:
1. `tools/patch-auto.mjs` compares the API files with the ones the page is built on (`tools/api-raw/`, kept in the repo, not published) and takes the **safe part**: values, weights, flags, new Uniques, new bases of a known group. The rules are in `tools/patch-safe.mjs`.
2. What a person has to decide keeps its old entry and is listed in `held`: new, lost or redefined affixes, lost or merged bases, lost marks, a renamed item whose old name is in our texts.
3. Something odd in the files (a field gone or new, a new `schema` or `rules_version`, impossible values, many entries gone) or a changed filter decision stops the whole patch (`hand`, nothing is taken).
4. Logic tests, strict translation check, browser test, visual check. Then the data is merged into `test`. It goes to `main` only as described below.

Branch `patch-auto` holds the candidate and `patch-report.json` (`status` ready, live or hand, `hand`, `held`, CHANGELOG draft). Nothing on that branch is edited by hand.

**Going live.** `tools/patch-trials.json` counts the patches a person checked and started (Actions > "Patch data live" > Run workflow). After two of them the safe part goes live on its own. A trial turned out bad: delete its line. Automatic off: set `need` to a high number. Undo a patch: `git revert` its two commits on `main` and set `need` high, or the next hourly run brings it back. `main` is merged back into `test` each time; when that fails, the report says so and it has to be merged by hand.

**What waits for a person** (`held` or `hand`): on `test`, run `node tools/patch-auto.mjs --all`. It takes everything and lists what to look at. Then:
- New affix: its text (`data/game.json`: `data.lid`, and its row in `data.lines`; one row per text) and the Quick Setup picks (`EZ_ARCH`). A known affix that says something else: the same. Take the game's wording from a Unique or passive with the same line (`lang/<code>.json` of the API has it in every language).
- Renamed affix: the report names the new id, add the pair to `OLD_ID` in `js/patch-check.js`.
- Commit the changed `tools/api-raw/` too: it says what the page is built on. The next run sees that nothing waits any more.

Tests must not write down a patch number, drop weight or exact item count, and a test with random drops needs a sample big enough for other random numbers, or patches stop there for nothing.
Item names in the page languages (`lang/*.json`, sections `bases` and `reds`) are the game's own, from the API's `lang/<code>.json`. The same run updates them; by hand: `node tools/names-from-api.mjs` (counts) and `--write`. Do not translate or edit them yourself, the next patch would overwrite it.
If the API ever closes, the page keeps working, and `tools/api-raw/` holds the last state.

## Worn gear test
`.github/workflows/hero-test.yml` runs `tools/hero-test.mjs` every night: it takes the gear of the heroes on the public ladder and compares what the filters of `test` and of `main` do with it. It turns red when more than 2 % of the items are newly hidden or more than 5 % lose their highlight. For a wanted change that is fine: it is quiet again once the change is on `main`. By hand: `node tools/hero-test.mjs`, with `--list` for the items the Leveling filter hides. It prints no hero names and stores nothing.

## Translations (`lang/*.json`)
- Page texts are keys in `ui3`: the English text is the key, the value is the translation. Thai (`th`) stays English. About and help texts stay English; the Guide is translated.
- New or changed English text: on `test` add only the German entry (step 1). The other languages are translated in one go before the merge to `main` (steps 2 to 4). Until then the page shows English there. The deploy of `main` runs `check --strict` and stops if anything is missing. Only new and changed keys are translated.
- A changed English text is a new key, so it counts as open in every other language until translated.
  1. Add the German entry first (`node tools/i18n.mjs apply file.json` with `{"de": {"English text": "Deutsch"}}`). German is the list of what has to exist.
  2. `node tools/i18n.mjs split` writes job files to `tools/.i18n/` (about 200 translations each, at most 7). Give every job to its own translator, all at the same time (for Claude: one subagent per job file). Each returns `{"<code>": {"English text": "translation"}}` for the languages in its job, uses the game's words listed under `game`, keeps `{n}`-style placeholders and translates whole sentences.
  3. `node tools/i18n.mjs apply tools/.i18n/*.out.json` takes all answers at once (all or nothing).
  4. `node tools/i18n.mjs check --strict` → 0 errors.
- Language files hold one entry per line, so git merges additions from two branches. Never rewrite them by hand onto one line; `node tools/i18n.mjs fmt` restores the layout. A branch made before this layout: take the new files, then `apply` that branch's translations again.
- `node tools/i18n.mjs harvest --lang de` lists visible English text that has no translation yet.
- `node tools/i18n.mjs unused` lists `ui3` keys whose text is nowhere in `js/`, `index.html` or `data/` (candidates only: text built at runtime from pieces is reported too; check before deleting).
- `index.html` carries a Content-Security-Policy meta. A new host (script, font, API) must be added there on purpose; `tests/logic-page.mjs` lists the allowed hosts. `tests/ui-smoke.mjs` fails on CSP violations (they appear as console errors).
- Vue templates live in `tools/templates.mjs`. After a change: `node tools/compile-templates.mjs`, and commit `js/templates.js` with it (also after a Vue update). The browser compiles nothing, so the CSP needs no `'unsafe-eval'`.
- No inline scripts and no `onclick="…"` in markup: the live page blocks both. The deploy puts the hash of the import map into the CSP (`tools/csp-hash.mjs`).
- No new static `style="…"` in markup: use a class in `css/theme.css` (the `u-*` utilities at its end are generated from the old inline styles). Inline `style` stays only for dynamic custom properties (`--c`, `--hc`) and properties a script also sets.
