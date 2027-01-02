# Oathfilter

A single-page loot filter builder and drop simulator for **Broken Oath**. Import, edit, test, and export filters using the native `BOFILTER 1` format directly in your browser.

* **Live:** https://2m22.github.io/Oathfilter/
* **Changelog:** [`CHANGELOG.md`](CHANGELOG.md) *(newest first)*
* **Note:** Unofficial fan tool, not affiliated with Crater Studios.

---

## Features & Usage

Use the live page above, or run a copy on your computer: no build step, but it needs a small local web server, because browsers block JavaScript modules when `index.html` is opened as a file. In the project folder run one of these and open the address it prints (Python: http://localhost:8000):

```
python3 -m http.server
npx http-server
```

The UI uses Vue 3 (module library), self-hosted in `vendor/`, and icon shapes from Lucide (in `js/dom.js`); the filter logic (`js/filter-engine.js`, which re-exports the engine modules `rule-format`, `rule-match`, `rule-eval`, `drop-sim`, `presets`, `easy-core`, `easy-gen`, `easy-state`, `build-import`, `display-lang` and the game catalog `catalog.js`; `js/modules.js`; the screenshot text reader `js/drop-check.js`, its browser side is `js/drop-ocr.js`) has no DOM or framework dependency, and `node tests/run.mjs` runs without a browser. `node tests/ui-smoke.mjs` is an optional browser check of folds, keyboard use and icons (needs Playwright, see the header of the file).

* **Editor:** Create and organize rule cards with action, rarity, item type, level, line, quality, count, colour, and sound. Search and filter across your rule list.
* **Quick Setup, Loot and Rule Editor:** Switch at the top of the **Editor** tab. **Quick Setup** builds a complete filter from a strictness (Leveling, Endgame, Uber Strict) and a few picks, **Loot** shows what happens to each kind of item, and the **Rule Editor** gives full control over every rule.
* **Drop Tester:** Simulate random drops against your active filter to see which rule matches each item, or check a drop screenshot directly against your rules. Click a dropped item (hidden ones stay on the ground, struck through) to see the rule that decided and change it there.
* **Import, Copy & Share:** Paste a `BOFILTER:1,...` code, load a saved/shared filter, or copy and share your setup from the top editor bar.
* **Modules:** A **Modules** tab, and the same cards as an overlay from the Rule Editor. Twelve cards cover the built-in modules (chase reds, armour bases, defence types, Ashen bases, caster and attack affixes, top tiers, Dwarven Runes, quivers, gems, cleanup), each with a few choices. Added rules land in the right place on their own and can be undone. You can save your own rules as a module, paste one, edit, duplicate, delete and share it by link. Own modules are stored in this browser only.
* **Data files:** `data/game.json` is the game catalog (bases, reds with their own ids, affix lines, tier weights, Idols), read by `js/catalog.js`. Do not edit it by hand: `node tools/import-gamefiles.mjs <game Data folder>` rebuilds it from the local game files and prints a diff report (`--write` saves it). Page translations live in `lang/<code>.json` (`ui3`: English text → translation); `node tools/i18n.mjs check` validates them, `todo` lists what is missing, `apply` writes new translations without reformatting, and `data/i18n-glossary.json` holds the game's own words per language (rebuilt with `glossary --write`), so translations use the game terms. `data/easy-mode.json` holds the Quick Setup groups (which affix lines each uses), the chip layout, the More chips and the strictness presets (edit it on GitHub; unknown ids are ignored with a console warning). `node tools/export-affix-db.mjs` writes `data/affix-db.json`, `data/affix-db.csv` and `data/easy-mode-matrix.md` from the code. Run `node tests/run.mjs` after changing the groups.
* **Game Presets:** Load the six built-in game filters (*All loot*, *Tidy*, *Strict*, *Very strict*, *End Game*, *Clear loot*) from the preset menu above the rule list.

---

## `BOFILTER 1` Format Reference

Filters start with `BOFILTER:1,<preset>` followed by pipe-separated rules (`|`). Rules are evaluated top-to-bottom: **the first matching rule wins**, and items matching no rule remain visible.

* **Rule Limit:** Up to **200 rules** per filter *(increased from 40 in Patch 87)*.
* **Base Rule Structure:** `|on,type,rarity,level,line,action,colour,quality,count,sound` *(10 integers)*.
* **Extended Options (`MORE` window):** Appended as `,3:key=value;key=value` *(where `3` is the filter version)*. Unrecognized fields are preserved unchanged on export.

| Key | Description | Notes / Limits |
| :--- | :--- | :--- |
| `t` | Tier | |
| `n` | Number of lines | |
| `s` | Sockets | |
| `i` | Item level range (`from-to`) | |
| `q` | Required level range (`from-to`) | |
| `g` / `gx` | Grade / Top grade | |
| `r` | Red items | `1` = reds only, `2` = chase reds |
| `u` | Unsworn | `1` = not unsworn, `2` = unsworn only |
| `rt` | Runes up to tier | |
| `b` | Base item(s) | Joined with `+` *(max 12)* |
| `a` | Named line(s) | Joined with `+` *(max 12)* |
| `rn` | Named red(s) | Joined with `+` *(max 12)* |
| `k` | Prefix / Suffix line count *(Patch 87)* | `1` = prefix only, `2` = suffix only (for `t`/`n`) |
| `d` | Defence type *(Patch 87)* | `1` Armour, `2` Evasion, `3` Energy Shield, `4` Ar+Ev, `5` Ar+ES, `6` Ev+ES |
| `na` | Not these lines *(Patch 87)* | Joined with `+` *(max 6)* |
| `nb=1` / `nr=1` | Invert base / red list *(Patch 87)* | Turns `b` / `rn` into *"none of these"* |
| `an=N` / `all=1` | Named line match mode *(Patch 87)* | `an=N` = any `N` lines, `all=1` = all of them *(incompatible with `nb`/`nr`)* |

* **New Item Types (Patch 87):** `33` (Dwarven Runes), `34` (Quivers).

---

## Release Workflow (`test` → `main`)

GitHub Pages (`.github/workflows/pages.yml`) deploys `main` to `/` and `test` to `/test/`, injecting `version.json` and the build ID into `index.html` for the in-app update banner.

1. **Changelog Format:** Add a new top heading `## <date>` *(or `## <date> (2)` for multiple merges on the same day)* at the top of `CHANGELOG.md`. Start every entry with a concise headline sentence, as the *"What's new"* banner displays the first sentence of each top-level item.
2. **Merge Check:** Ensure `.github/workflows/pages.yml` is included when merging `test` into `main` (`git diff main test -- .github/workflows/pages.yml` should be empty afterwards). Builds fail if the update check is present without `version.json` or a build ID.

---

## Credits & License

* **Drop Simulator Idea:** Lilshrimper
* **Sound List & Format Reference:** Community filter builder author
* **License:** Code is licensed under **GPL-3.0** (see [`LICENSE`](LICENSE)). *Broken Oath* names, item data, game art (`img/game/`, also visible in `img/link-preview.jpg` and the videos in `video/`) and game content belong to Crater Studios and are not covered by GPL-3.0.
* **Third-party parts:** they keep their own licences, the full texts are in the repository.

| Part | Licence | Text |
| :--- | :--- | :--- |
| Vue | MIT | [`vendor/vue-LICENSE.txt`](vendor/vue-LICENSE.txt) |
| Sortable | MIT | [`vendor/sortable-LICENSE.txt`](vendor/sortable-LICENSE.txt) |
| tesseract.js | Apache-2.0 | [`vendor/tesseract-LICENSE.txt`](vendor/tesseract-LICENSE.txt), parts inside it: [`vendor/tesseract.min.js.LICENSE.txt`](vendor/tesseract.min.js.LICENSE.txt) |
| Lucide icon shapes (`js/dom.js`) | ISC, some icons MIT | [`vendor/lucide-LICENSE.txt`](vendor/lucide-LICENSE.txt) |
| Alegreya Sans | OFL-1.1 | [`vendor/fonts/alegreya-sans-LICENSE.txt`](vendor/fonts/alegreya-sans-LICENSE.txt) |
| Barlow (in `css/fonts.css`) | OFL-1.1 | [`vendor/fonts/barlow-LICENSE.txt`](vendor/fonts/barlow-LICENSE.txt) |
| Cinzel (in `css/fonts.css`) | OFL-1.1 | [`vendor/fonts/cinzel-LICENSE.txt`](vendor/fonts/cinzel-LICENSE.txt) |
