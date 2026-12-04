# Oathfilter Audit Report

> **Snapshot of 2026-12-03.** Counts in this report (3338 tests, 704 smoke checks, 488 `ui3` keys) and findings such as Q-05 ("No `CONTRIBUTING.md`") describe that day, not the current `test` branch. Current rules are in `CLAUDE.md` and `CONTRIBUTING.md`; the project spec is `claude/oathfilter-spec.md` in the Claude project.

- **Branch / commit audited:** `test` at `b4b9abe` (the merge `9cae6e0` plus the Module Organizer commit "drop the card Insert button, make drag and drop visible", pushed to `test` by someone else while this audit was running). `origin/main` is at `3d64b72` (`9cae6e0` plus two issue-template commits)
- **Date:** 2026-12-03
- **Scope:** `index.html`, `js/`, `css/`, `data/`, `tools/`, `tests/`, `lang/`, `.github/`
- **Method:** reading the code, plus ad-hoc measurement scripts run against the real modules and a headless Chromium (scripts live in `/tmp`, not in the repo; each measurement below names what was run). Nothing in the game was tested; everything about game behaviour is taken from the code, the data files and the project's own notes.
- **Severity scale:** `CRITICAL` (data loss or security hole, fix now) · `HIGH` (wrong behaviour users will hit) · `MEDIUM` (real weakness, fix soon) · `LOW` (polish, small risk) · `INFO` (checked, no defect, or context)

## Summary

| Severity | Count | IDs |
|---|---|---|
| CRITICAL | 0 | |
| HIGH | 1 | E-01 |
| MEDIUM | 7 | E-02, D-02, C-01, C-02, U-01, SEC-01, Q-02 |
| LOW | 9 | E-03, C-03, U-05, S-01, S-02, SEC-02, SEC-04, Q-04, Q-05 |
| INFO | 16 | E-04, E-05, E-06, E-07, D-01, D-03, C-04, U-02, U-03, U-04, S-03, S-04, SEC-03, SEC-05, Q-01, Q-03 |

Verification results on `test` (run for this audit):

| Script | Result |
|---|---|
| `node tests/run.mjs` | 3338 passed, 0 failed |
| `node tests/ui-smoke.mjs` | 704 passed, 0 failed |
| `node tools/i18n.mjs check` | `ui3: 488 keys, 28 languages, 0 errors` |

The most important finding is **E-01**: finishing the Setup Wizard replaces an existing filter without asking when Easy Mode has never been applied. It was reproduced in a browser. Everything else is either a hardening item or a labelling gap.

---

## 1. Engine, Filter Logic & State Architecture

### E-01 · HIGH · The Setup Wizard overwrites an existing filter without a confirmation

- **Location:** `js/app.js:1315` (`wizMount({... onDone ...})`), compared with `js/app.js:1267` (`a==="apply"` handler)
- **Current state (code evidence):**
  - Line 1315: `if(F.rules.length&&!ezLinked()&&EZ.h){ezAsk=true;...}else if(ezApply())...` — the "Replace your rules?" question is only asked when `EZ.h` (the hash of the last Easy Mode output) is non-empty.
  - Line 1267 (the normal Apply button) asks whenever `F.rules.length&&!ezLinked()`, with no `EZ.h` condition.
  - When `EZ.h` is `""` (Easy Mode was never applied, or the user chose "keep my rules" earlier, which sets `EZ.h=""` at line 1270), the wizard calls `ezApply()` directly and replaces every rule.
  - **Reproduced:** headless Chromium, `localStorage["oathfilter4"]` seeded with a 3-rule filter, `oathfilter-easy` removed (fresh Easy Mode state), page opened, Editor → wizard shown → Next ×3 → Done. Result: 3 rules before, 19 rules after, no `.ezbanner`.
- **Risk / impact:** A user with a hand-made or imported filter who opens the wizard (Start page "Quick Filter", or "Replay Wizard") loses it. The toast says "Ctrl+Z undoes it", but Ctrl+Z only works in the Editor view and not while a text field has focus (`js/app.js:550`). The wizard is the first thing new users touch, so this is the most likely data-loss path in the app.
- **Concrete fix:** Use the same condition as line 1267: `if(F.rules.length&&!ezLinked()){ezAsk=true;wizAsk=true;ezPreview();ok=false;}`. If the intent of the `EZ.h` check was to not ask for the untouched default filter, compare against the default filter explicitly (for example `F.preset!=="-1"` or "all rules equal the loaded preset") instead of using `EZ.h` as a proxy. Add a smoke test: seeded 3-rule filter + empty `oathfilter-easy` → finishing the wizard must show the replace banner and leave `oathfilter4` unchanged until confirmed.

### E-02 · MEDIUM · Idol line choices are silently cut at 60 although 69 lines are offered

- **Location:** `js/easy-gen.js:55` (`ezSane`, `s.ia=Array.isArray(o.ia)?[...new Set(o.ia)].filter(id=>EZ_IDOLIA.has(id)).slice(0,60):null`)
- **Current state:** `EZ_IDOLIA` holds 21 Grand + 48 normal = **69** line ids (measured). The user can tick all of them in the Idols step (`js/app.js:1158` area). `ezSane` keeps only the first 60 ticked. Measured: passing all 69 ids returns `s.ia.length === 60`.
- **Risk / impact:** The last 9 ticked lines disappear with no message on the next `ezSane` call (every `easyGen`, `ezTouched`, load). Which lines are lost depends on click order, so users cannot predict it.
- **Concrete fix:** Replace the literal with the real upper bound, `.slice(0,EZ_IDOLIA.size)`, or drop the slice (the `filter` against `EZ_IDOLIA` and the `Set` already bound the size). The rule budget is not at risk: all 69 lines are at most 12 rules of 6 lines.

### E-03 · LOW · `EZ_IDOLRARE` uses a hard-coded weight threshold and has a dead variable

- **Location:** `js/easy-gen.js:36` (`const minw=G.length?G[0].w:0,rare=G.filter(x=>x.w<=4).map(x=>x.id);`)
- **Current state:** `minw` is computed and never used. The "rarest" set is defined by the literal `<=4`. Today this yields weights 1 and 4 = 10 lines (measured: Grand weights `1,4×9,30×5,40×2,60×3,70×1` across 21 lines).
- **Risk / impact:** If a patch adds a Grand weight of 2, 3, 5 or 10, the automatic pre-selection silently changes meaning or stays frozen at ≤4. The comment says "weight 1 and 4"; the code does not enforce that intent.
- **Concrete fix:** Derive the set from the data (the lines whose weight is among the two lowest distinct weights, or below the next step by a ratio), delete `minw`, and add a test that asserts `EZ_IDOLRARE` equals the lines with the two lowest distinct weights.

### E-04 · INFO · 200-rule limit measured in worst cases; the guard works

- **Location:** `js/easy-gen.js:193-196` (pack/merge fallback), `js/easy-gen.js:191` (`R.push(...H)`), `js/app.js:1099` (`ezApply` refuses over the limit), `js/rule-format.js:8` (`EASY_PACK_LIMIT=MAX_RULES`), `js/config.js:8` (`MAX_RULES=200`)
- **Measured (script `worst2.mjs`, 3 presets × lv 0/1 × tk 1–3 × rl 0/60/84 × highlight 0/1 × Idol mode match/all, always all 30 gear picks + all 45 T0 lines + 60 Idol lines + Sell gems + Dwarven Runes):** maximum 163 rules (Uber Strict, Leveling on, tier keep 1, highlight off, Idols match). No combination exceeded 200.
- **How it behaves over the limit:** `easyGen` first re-runs with shared colours, then with one shared list. If the result is still larger than 200, `ezApply` shows "Not applied" and the preview (`app.js:1099`); the Copy button shows `n / 200` (`app.js:269-271`); Share offers merging (`app.js:888-892`).
- **Not measured:** an imported build (`bld`) combined with many picks. The build importer alone may use up to `BUILD_RULES=100` (`js/config.js:21`) before it falls back to chunking, so build + all picks + all T0 could pass 200. The guard would catch it, but the user would see "Not applied" instead of a smaller automatic result.
- **Risk / impact:** None found today.
- **Concrete fix:** Optional: add a worst-case unit test with a large imported build so a future data change that pushes the count over 200 fails in CI rather than in the browser.

### E-05 · INFO · Rule order and format validity verified

- **Location:** `js/easy-gen.js:98` (`mk` sends Hide/Sell/Salvage actions to `H`), `js/easy-gen.js:191` (`R.push(...H)`)
- **Measured (scripts `order.mjs`, `valid.mjs`):**
  - 18 combinations including the demo build (`data/demo-build.json`, imported through `bzParse`): no show/highlight rule appears after the first Hide/Sell rule. So Hide and Sell cannot shadow Core-touched, Rune bases, Truesworn, Ashen & Gnome, or any Idol beam rule (first match wins).
  - 216 combinations (3 presets × 4 pick sets × Leveling on/off × 3 Idol modes × 3 shape sets, random `ia`/`t0`): encode → decode → encode round trip identical, no `a=` list above `MAXL.a=6`, no `b/rn/na` list above its limit, no empty named list, `rulesIssues` returned no error.
- **Limits of the measurement:** one imported build; builds with other item types are not covered.

### E-06 · INFO · `ezSane` and migrations survive corrupt input

- **Location:** `js/easy-gen.js:41-58` (`ezSane`), `js/easy-state.js:10-11` (`ezLoad`)
- **Measured (script `sane.mjs`):** `null`, string, number, array, an object with wrong types in every field, a `__proto__` payload in `arch`/`keep`, 100 000-element `ia`/`t0` arrays: no exception, defaults applied, `Object.prototype` not polluted. Migrations verified: `arch.elem/dot/def` expand to the new groups, `idol:"orbit"` sets `arch.orbit`, `rl:90` becomes 84. `ia: null` stays `null` (automatic), `ia: []` stays "none".
- **Note:** `pre` is not checked against `EZ_PRESETS` in `ezSane` (only length-limited, `easy-gen.js:46`). An unknown preset id is handled later by `ezBadge` (`js/easy-state.js:31`), which shows "Custom". Fine as is.

### E-07 · INFO · Overwrite protection (`EZ.h`) semantics

- **Location:** `js/easy-state.js:9` (`ezHashF`), `js/easy-state.js:15` (`ezLinked`), `js/app.js:1254` (`if(!ezLinked())snap()`)
- **Current state:** The hash covers the encoded rules without the `BOFILTER:1,...` header. Rule names are not part of the game code, so renaming a rule keeps Easy Mode linked; any change to a rule's fields, order or count unlinks it (badge turns to "Custom", the next Apply asks). Undo history stores the Easy Mode state with each snapshot (`ezRestore`, `app.js:490-493`).
- **Risk:** None beyond E-01, which bypasses the check on one path.

---

## 2. Game Data, Spec Compliance & "Real vs. Guessed"

### D-01 · INFO · Idol data matches the expected numbers

Measured with `data.mjs` against `AFF` (loaded from `data/affix-db.json`):

- 313 affixes in total; 115 gear affixes with `tier_in_filter: true`, **198 Idol affixes all with `tier_in_filter: false`**.
- Idol split: **173 normal (all weight 100)** and **25 `IdolGrand`** with weights `1×1, 4×9, 30×7, 40×2, 60×5, 70×1` (sum 25).
- Every Idol affix resolves to a line text (`LINEN`), none is missing.
- Named-line list (`DATA.lines`, 115 lines): all `idol_*` lines are offered either in the Grand list (21) or the normal list (48); none is left out.
- No orphaned ids: every id in `EZ_ARCH` (gear and Idol lists) exists in `LINEN` and `EZ_LINEIDS`; every id-like string in `data/easy-mode.json` exists in the data; all 45 `EZ_T0` lines resolve.
- Data stamp: `DATA_BUILD = {build:100, read:"2026-12-03", apiChecked:101}` (`js/config.js:17`).
- The two groups `IdolMove` ("increased Movement Speed") and `IdolMovement` ("more Damage with Movement Skills") are different affixes, not duplicates.

### D-02 · MEDIUM · Several unverified mechanics are labelled only in code comments, not in the Guide or UI

- **Location:** `js/easy-gen.js:149` (base list `b=` on Idol rules "not yet tested in game"), `js/easy-gen.js:170` (`count:1` read as "2+ lines", "not yet tested in game"), `js/easy-gen.js:171` (tier 6 together with a named line "not yet tested in game"); `index.html:279-297` ("Real vs. guessed" panel); `js/app.js:1158` (Idols card hint)
- **Current state:**
  - The Idols card does say "Named lines on Idol rules are not confirmed in the game yet" (`app.js:1158`). Good.
  - The Idol **shape** rules (`b=` base list on type 14), Endgame's "Keep top-roll Rares (2+ lines)" (`count:1`), and Uber Strict's "Keep T0 (Riven) Rares" (`t=6` with `a=`) are generated for every user, and none of them is mentioned in the "Real vs. guessed" panel or in an Easy Mode hint.
  - The panel's "Verified" list names the code format, rule order, limit and Sell behaviour; its "Assumed" list names Drop Test samples and affix groups. The three mechanics above fit neither list.
- **Risk / impact:** Users cannot tell that part of the generated filter relies on untested game behaviour. If one of these does not work in game, the symptom (an Idol shape filter that ignores shapes, a T0 rule that never matches) will look like a page bug.
- **Concrete fix:** Add one "Assumed" bullet in `index.html` "Real vs. guessed" listing: Idol shape base lists, `count` meaning "2+ lines" in Endgame, tier 6 combined with named lines in Uber Strict. Add a one-line hint next to the Idol shape picker and the Endgame/Uber Strict cards. Keep the dated comments in the code and move the list of "untested in game" items to a single constant or doc so they stay in sync.

### D-03 · INFO · Sell on gems and runes

- **Location:** `js/easy-gen.js:40` (comment on `gems`), `js/easy-gen.js:144-146`
- **Current state:** "Sell gems" is generated only when the user chooses it. The comment states a gem under a Gems Sell rule is sold on landing. Dwarven Runes use Hide, with a comment that Sell does not work on them (confirmed in game 25.11.2026, per the comment). The Guide lists "How a Gems rule reads" under "Guessed" (`index.html:292`). Labelling is adequate here.

---

## 3. In-Game Colors & Drop Card Color Suggestions

### 3.1 What the game data and spec actually contain

| Item | Source in the repo | Status |
|---|---|---|
| The `colour` field of a rule | `README.md:30`, `js/rule-format.js:33` (`FIELDS`), 10th integer layout `on,type,rarity,level,line,action,colour,quality,count,sound` | Part of the BOFILTER 1 format |
| Eight colour indexes 0–7 | `js/rule-format.js:32` (`COLOURS`) | The index range matches what the page reads and writes; no data file lists it |
| Colour **names** Ember, Jade, Frost, Bone, Gold, Blood, Ash, White | `js/rule-format.js:32`, `index.html:253`; `index.html:323` credits the community "Broken Oath Builder" for "colour and sound names" | **Taken from a community tool, not from the game files** |
| Colour **hex values** (`#e8901c`, `#4deb85`, `#5cc7ff`, `#fff2d6`, `#ff990d`, `#d4382f`, `#9a9a9a`, `#ffffff`) | `js/rule-format.js:32` | **The page's own approximation.** `data/game.json` contains 0 hex codes and 0 uses of "colour/color"; `data/affix-db.json` contains 0 colour words |
| Rarity colours (Normal, Magic, Rare, Unique, Misc) on drop cards | `css/theme.css:223` (`#c9c4b8`, `#7f98ff`, `#ffd36b`, `#ff7a4d`, `#6e7b8b`) | **Page convention.** No rarity colour exists in the data |
| Beam colour | the same colour index as the highlight | In the format there is no separate beam colour field; beam is `action 3` with the rule colour |
| Item text, border, tag colours in game | none in the repo | **Not defined anywhere** |

### C-01 · MEDIUM · Colour names and hex values are presented as game facts without a provenance note

- **Location:** `index.html:253` (Guide: "Colours. Ember, Jade, Frost, Bone, Gold, Blood, Ash and White."), `js/rule-format.js:32`, `js/app.js:156` (colour swatches), Drop Test cards (`js/app.js:434`, `css/theme.css:232`)
- **Current state:** The Guide lists the eight names as plain fact. The swatches and the drop-card border use the page's hex values. Nothing says the hex values are approximations or that the names come from a community tool.
- **Risk / impact:** A user picking "Gold" on the page may get a visibly different colour in game; the Drop Test border colour is not what the game draws. The "Real vs. guessed" panel is the page's honesty mechanism and omits this.
- **Concrete fix:** Add to "Real vs. guessed" → Assumed: "Colour names come from a community tool; the page's colours are approximations of the game's." Add the same words to the Drop Test hint. If the exact in-game values are ever available, store them in `data/` and read them from there.

### C-02 · MEDIUM · Two page colours fail WCAG AA for text on the card background

- **Location:** `css/theme.css:223-224` (`.drop[data-r=X]{--rc:#6e7b8b}`, `.drop .nm{...color:var(--rc)...}`), `js/rule-format.js:32` (Blood `#d4382f`), `js/app.js:461` (`.dp .lbl` uses the rule colour as text colour), `js/easy-gen.js:160` (Easy Mode's "Show T1 Idols" uses colour 5 = Blood)
- **Measured (relative-luminance contrast against `--bg-card #1c222b`, script inline):**

| Colour | Hex | Ratio on card | AA text (4.5) |
|---|---|---|---|
| Rarity X (misc) name text | `#6e7b8b` | 3.71 | fail |
| Blood (colour 5) as text | `#d4382f` | 3.36 | fail (passes 3.0 for borders/large text only) |
| Everything else checked (N 9.19, M 5.97, R 11.26, U 6.20, text-muted 6.54, text-dim 4.99, accent-gold 7.67, Ember 6.43, Jade 10.31, Frost 8.43, Bone 14.41, Gold 7.47, Ash 5.68, White 15.99, hide/show/hl/beam/sell foregrounds 5.78–9.58) | | ≥ 4.99 | pass |

- **Risk / impact:** Item names of misc drops (runes, gold, gems) and red-highlighted drops are the hardest to read on the dark card. Blood is also the colour the engine gives to "Show T1 Idols".
- **Concrete fix:** For drop-card **text**, use a lightened text tone derived from the colour (for example mix 35% white into the swatch) and keep the original hex for the border and the beam. Raise rarity X to at least `#8a97a8` (≈ 5:1). Do not change the hex stored for Blood in the filter UI unless the in-game value is known.

### C-03 · LOW · Ember and Gold are almost the same colour in the picker

- **Location:** `js/rule-format.js:32` (index 0 `#e8901c`, index 4 `#ff990d`)
- **Current state:** The RGB distance is 29 (Bone vs. White is 43; Blood vs. Unique-orange is 84). Contrast between the two is 1.16.
- **Risk / impact:** The engine uses both for different meanings (Ember for Core-touched and Truesworn, Gold for every beam, see C-04). In the picker and in Drop Test cards they cannot be told apart. This may also be true in game; the repo cannot tell.
- **Concrete fix:** Show the colour **name** next to or inside the swatch (the buttons only have a `title`/`aria-label`, `app.js:156`). Do not alter the hex values without game data.

### C-04 · INFO · Which colours Easy Mode actually writes

From `js/easy-gen.js`, `js/presets.js:28-33`, `js/easy-core.js` (measured on generated rules, `EZ_ARCH[*].col` all = 7):

| Rule | Action | Colour index |
|---|---|---|
| Core-touched (`easy-gen.js:140`) | Highlight + beam | 0 Ember |
| Truesworn bases (`easy-gen.js:143`) | Highlight | 0 Ember |
| Gnome-made Rares, Ashen bases (`presets.js:29-33`) | Highlight | 6 Ash |
| Gear picks, all 30 groups | Highlight (or Show) | 7 White |
| Max resistances, Skill levels | same as the first pick | 7 White |
| Rare Idol lines, Idol lines (`easy-gen.js:154-155`) | Highlight + beam, Chime | 4 Gold |
| Keep T0 (Riven) Rares, Keep top-roll Rares | Highlight + beam (Chime for T0) | 4 Gold |
| Top-roll Idols (Uber Strict) | Highlight + beam, Chime | 4 Gold |
| Show T1 Idols (`easy-gen.js:160`) | Highlight + beam when Highlight is on | 5 Blood |

### 3.2 Recommendations for Drop Cards

The Drop Test card already takes its **border** from the matching rule's colour (`--hc`, `css/theme.css:232`), so a card for a highlighted drop shows the colour the rule would show. The recommendations below concern (a) the **rarity bar and name colour** the page chooses itself and (b) the labels and colours Easy Mode should write so that cards read clearly. All colours below are existing palette entries, so they round-trip into a BOFILTER code. Every entry is a **proposed visual convention**, not a game fact, unless marked.

| Case | Card colour (existing palette entry) | In-game reference | Why | Backing |
|---|---|---|---|---|
| Rare Grand Idol line, weight 1 or 4 (Easy Mode "Rare Idol lines") | Gold (4) beam + Chime, as written today | Gold is the index the engine writes; in-game look unknown | Highest drop value; stays the only Idol beam colour so it reads as "chase" | Colour index and Chime are format-valid; the line choice rests on the Grand weights in `affix-db.json` (verified); named lines on Idol rules are **not confirmed in game** |
| Normal Idol line (weight 100) | Today also Gold (4). Proposed: Bone (3) with beam | none | Weight-100 lines are common; the same colour as the 1/4 lines hides the difference between a very rare and an ordinary Idol drop (E-02 and the 10-line "rare" set make this distinction meaningful) | Proposed convention |
| Idol with a top-roll line (Uber Strict) | Gold (4) beam + Chime, as written today | Top roll on Idols works in game (tested by the developer, per `easy-gen.js:159`) | Rare combination, wants the strongest cue | Behaviour: tested by Mathies per code comment; colour: convention |
| T0 (Riven) Rare / T0 highlight roll | Gold (4) beam + Chime, as written today | tier 6 = "T0 lines" entry (export of 01.12.2026, `easy-gen.js:171`) | Same tier of value as the rare Idol lines | Tier entry confirmed by an export; colour is convention; combined with named lines **unconfirmed** |
| Core-touched | Ember (0) beam, as written today | Core-touched is the game's own End Game preset rule | Distinct hue family (orange) from Gold; because Ember ≈ Gold (C-03), add the colour name to the card label | Type 13 is a game type; colour is convention |
| Rune bases | Show only, neutral name colour (`--text-muted`) | The game's End Game preset also keeps them | They are always kept, not chased; a loud colour would drown real drops | Convention |
| Truesworn bases | Ember (0) highlight, no beam | none | Valuable but frequent enough for no beam | Convention |
| Ashen & Gnome-made bases | Ash (6) highlight | none | Muted grey says "base to check", not "chase" | Convention |
| Gems and Dwarven Runes | no highlight colour; use the Hide / Sell badge colours (Sell violet `#a78bfa`, 5.88:1) | Sell turns gear into gold; Dwarven Runes give none (Guide, "Verified") | These cases are about the **action**, not a colour | Sell behaviour verified per the Guide; badge colours are convention |
| Gear picks (all 30 groups, White 7) | White (7) highlight | none | Neutral "matches your build" cue, leaves the stronger colours free | Convention |
| "Show T1 Idols" (today Blood 5) | Replace Blood with Frost (2) | none | Blood on the dark card is 3.36:1 (C-02); Frost is 8.43:1 and still a different hue | Proposed |
| Hidden, unverified or special cases | Dashed border plus the label "unverified" in `--text-dim` (4.99:1); misc rarity X at ≥ `#8a97a8` | none | Mirrors the "Real vs. guessed" panel; keeps the claim in the card, not only in the Guide | Proposed |

---

## 4. UI/UX Flow, Onboarding Wizard & Interaction Design

### U-01 · MEDIUM · The wizard's Next button is below the fold on most viewports from step 2 on, and on phones from step 1

- **Location:** `#wizNav [data-wiz=next]` (built in `js/wizard.js:16`), layout in `css/theme.css` (`.wiznav`)
- **Measured (script `vp.mjs`, Chromium; "visible" means the button is inside the viewport after `scrollTo(0,0)` with no scrolling):**

| Viewport | Step 1 | Step 2 | Step 3 | Step 4 (Done) |
|---|---|---|---|---|
| 1440×900 | visible | below (top 881) | below (top 1184) | visible |
| 1280×720 | visible | below (top 881) | below (top 1184) | visible |
| 1024×768 | visible | below (top 921) | below (top 1264) | visible |
| 768×1024 | visible | visible | below (top 1351) | visible |
| 420×800 | below (top 1102) | below (top 1332) | below (top 2152) | visible |
| 360×640 | below (top 1102) | below (top 1422) | below (top 2383) | visible |

  No horizontal overflow was found at any width, and no script errors appeared.
- **Risk / impact:** Step 1 (the first thing a new user sees) shows its Next button without scrolling on desktop, but not on phones. Step 3 (Idols) always needs scrolling because the shape picker, the Grand chips and the "More (48)" fold sit above the buttons.
- **Concrete fix:** Make `.wiznav` sticky at the bottom of the wizard card (`position:sticky;bottom:0` with the obsidian background), or repeat a compact Next in the step bar next to the "rules" pill. Add a smoke check that `#wizNav` is inside the viewport at 420×800 for every step.

### U-02 · INFO · The per-card "Insert" button in the Module Organizer was removed during this audit

- **Location:** `js/module-ui.js` (commit `b4b9abe`; before it, line 107 held `<button ... @click="insertIds([m.id])">... Insert</button>`)
- **Current state:** The card buttons are gone. What remains for inserting: drag a card onto the rules (new grip icon at `:76`, hint at `:124`, drop line with an "Insert here / Move here" tag), tick cards and press "Insert N selected modules" (`:136-137`), the insert-point number field `#mdAt` (`:134`) and the insert gaps (`:154`, `:164`, mouse-only by design).
- **Note:** The keyboard path for a single module is now checkbox + the bulk button. That works, but it is one more step than before. An earlier draft of this report listed the button as still present; it was re-checked after the new commit and is no longer there.

### U-03 · INFO · Organizer drag and drop

- **Location:** `js/module-ui.js:74` (`:draggable`, `@dragstart="dragMods"`), `:121` (`@dragover/@dragleave/@drop`), `:248-271` (`dragMods`, `dropRules`), `:273` (`moveRule`)
- **Current state:** HTML5 drag and drop (mouse only; browsers do not fire it from touch). Alternatives without a mouse: `moveRule`, the number field `#mdAt`, the bulk insert button. The gap buttons are `tabindex="-1"` inside `aria-hidden` rows. Dragging is disabled in Easy Mode (`:draggable="!easy&&..."`).
- **Tests:** commit `b4b9abe` added smoke checks for the grip icon, the drag hint and a dispatched `dragstart` (`tests/ui-smoke.mjs:375-382`). A full drop (card onto a rule gap, rule reorder) is not exercised.

### U-04 · INFO · Accent colour swatches are gone

- **Location:** removed in `54b880c`; `js/wizard.js`, `css/theme.css`, `tests/ui-smoke.mjs`
- **Current state:** No references to `data-acc`, `ACC` or `oathfilter-accent` remain in `js/` or `css/`. The CSS still carries the `--oath-gold` / `--oath-amber` variables with fixed fallbacks (`css/theme.css:855`). 28 language files still contain the ui3 key "Accent colour" (see Q-04). Nothing else leaks from the feature; there is no card colour state to migrate (the swatches were never stored in `oathfilter-easy`).

### U-05 · LOW · The wizard replay label still says "Onboarding Wizard"

- **Location:** `js/wizard.js:18` (the "↺ Replay Onboarding Wizard" button)
- **Current state:** Everywhere else the feature is called Setup Wizard (CHANGELOG, Start page).
- **Fix:** Rename to "↺ Replay Setup Wizard", update the ui3 key in 28 language files and the smoke test.

### Click-path coverage

Landing → Quick Filter → wizard → Done card is covered by `tests/ui-smoke.mjs` (4-step wizard, Skip/Back/Next order, Share, replace confirmation, replay, landing click). Keyboard paths (`Ctrl+K`, `Ctrl+Z`, `Esc`, arrow keys), tablet widths other than those in U-01, and the Done-screen "Share" without overwriting the active filter were **not** audited by hand beyond what the smoke test asserts.

---

## 5. CSS, Visual Hierarchy, Accessibility & Performance

### S-01 · LOW · Doubled fallbacks in CSS variables

- **Location:** `css/theme.css` lines 860, 861, 870, 873, 884, 885, 902, 921, 924, 930 (10 lines)
- **Current state:** e.g. `color-mix(in srgb,var(--oath-gold,var(--oath-gold,#eab308)) 25%,transparent)`. The nested `var(--oath-gold, var(--oath-gold, ...))` is a leftover of the swatch work and does the same as one level.
- **Risk:** None functionally; noise that invites mistakes.
- **Fix:** Replace `var(--oath-gold,var(--oath-gold,#eab308))` by `var(--oath-gold,#eab308)` (one sed pass), or define `--oath-gold` once on `:root` and drop the fallbacks.

### S-02 · LOW · Many inline styles bypass the theme

- **Location:** 64 `style="` in `js/app.js`, `js/module-ui.js`, `js/wizard.js`, `js/testdrop-ui.js`; 44 in `index.html`
- **Current state:** Mostly small margins (`margin-top:8px`, `margin:6px 0 8px`) plus the dynamic custom properties (`--hc`, `--c`) that must be inline.
- **Risk:** Inline spacing cannot respond to the theme or media queries and is invisible to the CSS review; it is also the reason a CSP without `style-src 'unsafe-inline'` is impossible (see SEC-01).
- **Fix:** Move static inline styles into small utility classes in `css/theme.css`; keep only dynamic custom properties inline.

### S-03 · INFO · Accessibility and layout hygiene found in the CSS

- `color-scheme: dark` is set globally (`css/theme.css:40`), so native scrollbars and form controls render dark; `.ezidols .ezidmore .chips` and `.ezpm .chips` have their own thin dark scrollbars (`css/theme.css:899, 950`).
- 14 `:focus-visible` rules, 5 `prefers-reduced-motion` blocks, `pointer:coarse` rules, breakpoints at 520/560/700/820/900/1100 px and a `max-height:820px` rule; only 5 `!important`.
- Text contrast of the main tokens passes AA (see C-02 for the two exceptions).
- **Not measured:** dead or redundant selectors (no CSS-coverage run was done), AAA contrast, screen-reader output.

### S-04 · INFO · Client-side size and load

- **Measured (`perf.mjs`, headless Chromium):** with a 162-rule Uber Strict filter loaded (all picks, all T0, 60 Idol lines): **6 660 DOM nodes** in the Editor (about 41 per rule row), JS heap 10 MB, 160 chips in the Easy Mode box. Page weight: `css/theme.css` 87.6 KB (fonts are inlined as base64 in `css/fonts.css`), `js/` about 4.4k lines (many very long lines).
- **Event listeners:** document and window listeners are added once at start-up (`js/app.js:47-54`, `246-255`, `1373`); no per-render `addEventListener` was found, and only one `removeEventListener` exists in the code. No leak found by reading; no tab-switch stress test was run.
- **OCR:** Tesseract is loaded only on first use (`js/drop-check.js:680`, `js/app.js:1056-1061`).

---

## 6. Security, Privacy & Sharing Architecture

### SEC-01 · MEDIUM · Five CDN resources load without Subresource Integrity, and there is no Content-Security-Policy

- **Location:** `index.html:17` (Tailwind browser build, a **synchronous** `<script src>`), `index.html:39` (sortablejs 1.15.7), `index.html:40` (lucide 1.77.0), `index.html:42` (import map → vue 3.5.46 ESM), `js/config.js:34` and `js/drop-check.js:680` (tesseract.js 5.1.1, injected as a `<script>` at runtime). No `<meta http-equiv="Content-Security-Policy">` exists; no `integrity=` attribute appears in `index.html`.
- **Current state:** All versions are pinned (good), but none is hash-pinned. The Tailwind script blocks rendering and generates CSS at runtime. The page keeps rules, modules and share links in `localStorage` on the same origin, so a compromised CDN file could read and change all of it.
- **Risk / impact:** Supply-chain exposure for a site that handles user filters and links; also a first-paint dependency on a third party (Tailwind) for a page whose own CSS is local.
- **Concrete fix:** Add `integrity` and `crossorigin="anonymous"` to the four `<script>` tags; import maps have an `integrity` section for module URLs (browser support is not universal, so the self-hosted option is the safer route). Better, self-host the pinned files under the Pages site (the site is static and already ships its fonts inline). Add a CSP `<meta>` limited to what the page needs (`script-src 'self' <cdn>`, `connect-src 'self' <share worker>`, `img-src 'self' data: blob:`, `worker-src blob:`); inline styles (S-02) and the Tailwind browser build make a strict `style-src` hard, so the order is: self-host first, CSP second.

### SEC-02 · LOW · `esc()` does not escape single quotes

- **Location:** `js/app.js:62` (`const esc=s=>String(s).replace(/[&<>"]/g,...)`)
- **Current state:** Escapes `& < > "`. A search for single-quoted attribute templates that interpolate user data (`='${...}'`) found none, so there is no live hole.
- **Risk:** A future template with `'`-quoted attributes would be injectable.
- **Fix:** Add `'` → `&#39;` to `esc` and a unit test with `'"><img onerror=...>`.

### SEC-03 · INFO · XSS probe results (what was tested, and what was not)

- **Method:** headless Chromium with payloads `<img src=x onerror="window.__x=...">` in the share link (`#s=p...` filter name, author name, three rule names), a `#buildz=` build (build name), and the module store (`oathfilter-modules` name).
- **Result:** Share preview and build preview rendered the payload as **escaped text** (`&lt;img src=x onerror=...`); no handler ran; no injected `<img>` elements; `window.__x` stayed empty.
- **Static findings:** user strings in `innerHTML` templates go through `esc()` (no unescaped `name`/`title` interpolation found by search); the Organizer uses Vue text interpolation (`{{ m.name }}`, `js/module-ui.js:79`) which is escaped by Vue; no `eval`, `new Function`, `document.write` or inline `on*=` attributes (the `.onclick=` assignments in `app.js` are JS properties). OCR text goes into a `<textarea>` value (`js/app.js:1064`).
- **Not tested:** rule names after loading a shared filter into the Editor rows, and the Organizer list with the hostile module name (the module probe did not reach the rendered list, so that vector is **inconclusive**, not clean); OCR output paths beyond the textarea. See Q-03.

### SEC-04 · LOW · The OCR "never uploaded" note does not mention the library download

- **Location:** `index.html:116` ("Read on your device, never uploaded."), `js/app.js:1056` ("Loading the text reader… (first time only, about 10 MB)"), `js/drop-check.js:680`
- **Current state:** The screenshot never leaves the browser (the call is `Tesseract.recognize(blob, lang, ...)` in the page, `app.js:1061`). On first use the library is fetched from jsDelivr; tesseract.js 5.1.1 sets its default `workerPath` to jsDelivr (`src/worker/browser/defaultOptions.js`, fetched for this audit). The default `corePath` and `langPath` (the wasm core and the language data) are not in that file and were **not verified**; the project passes no custom paths (`createWorker` is not used, no `langPath` appears in the code).
- **Risk / impact:** The statement is accurate for the image. A privacy-minded user may still want to know that a third-party host sees a download request.
- **Fix:** Add "The reader (about 10 MB) is downloaded from a CDN once; your image is never uploaded." Or self-host `worker`, `core` and the language data and pass the paths.

### SEC-05 · INFO · Network requests to the share service

- **Location:** `js/app.js:828-829` (POST of the code and rule names), `js/app.js:996` (GET `…/s/<id>` when a `#f=` link is opened), `js/config.js:31` (`SHARE.url`)
- **Current state:** The POST happens only after the user clicks Share. Opening a `#f=` link triggers a GET for that id (needed to read the link; the preview asks before anything is loaded). Other fetches are same-origin (`version.json`, `CHANGELOG.md`, `lang/*.json`, `data/demo-build.json`). The post body contains `bofilter` and `ruleNames` only; `filterName`/`authorName` are read from links but not sent (`shPayload`, `app.js:824`). Rule building, the Drop Test and OCR run locally. Offline links (`#s=`) and build links (`#buildz=`) are decoded with a size cap (`SHARE.maxUnpacked = 262144`, `app.js:807, 819`).
- **Note on the brief:** "Data is sent only on explicit Share clicks" holds for **uploads**. A GET with the link's id also happens when someone opens a `#f=` link, which is expected.

---

## 7. QA, Test Coverage, i18n & DevOps/Repo Hygiene

### Q-01 · INFO · Verification run

Executed for this audit on `test` at `b4b9abe` (re-run after the Organizer commit; before it: 683 smoke checks, 485 keys):

```
node tests/run.mjs            -> 3338 passed, 0 failed
node tests/ui-smoke.mjs       -> 704 passed, 0 failed  (four passes: Lucide, no Lucide, throwing Lucide, 420 px)
node tools/i18n.mjs check     -> ui3: 488 keys, 28 languages, 0 errors
                                 glossary hints: 345 in 25 languages (informational)
node tools/i18n.mjs todo      -> {}   (nothing to translate)
```

### Q-02 · MEDIUM · CI deploys but never runs the tests

- **Location:** `.github/workflows/pages.yml` (the only workflow; no step runs `tests/run.mjs`, `tests/ui-smoke.mjs` or `tools/i18n.mjs`)
- **Current state:** Every push to `main` or `test` builds and deploys the site. `git push origin test:main` therefore publishes whatever is on `test`, tested or not. Branch protection is not set (the attempt returned HTTP 403 through the project's proxy, so the user has to set it); there is no `package.json`, so the logic tests need nothing but Node, while the UI smoke test needs Playwright installed outside the repo.
- **Risk / impact:** A broken `main` goes live on merge.
- **Concrete fix:** Add a `test` job that runs `node tests/run.mjs` and `node tools/i18n.mjs check` on every push (both need only Node), and make the deploy job depend on it. Optionally add `npx playwright install chromium` and `tests/ui-smoke.mjs` with the `OF_*` variables. If branch protection is later enabled, the direct `test:main` push workflow will stop working; plan a PR-based merge at that point.

### Q-03 · INFO · Test coverage gaps (counted by search in `tests/run.mjs` / `tests/ui-smoke.mjs`)

| Feature | `run.mjs` | `ui-smoke.mjs` | Gap |
|---|---|---|---|
| Idol lines, `ia === null` auto-select | covered (6 refs, "Rare Idol lines" 3) | none | No UI test that the Idols step shows the automatic selection and that clicking a chip switches to a user array |
| Wizard flow and Done card | n/a | covered (`runWizard`) | **No test for the existing-filter overwrite (E-01)** |
| Wizard replay, landing click | n/a | covered | |
| Share button / share links | 5 refs | 10 refs | Hostile names (SEC-03) are not tested |
| XSS / escaping | none | none | No test with `<img onerror>` in names, share data, module store, build name |
| 200-rule overflow ("Not applied") | 7 refs (engine) | none | The UI path (`app.js:1099`) is untested |
| Module Organizer drag and drop | 1 ref | partial (`ui-smoke.mjs:375-382`: grip, hint, `dragstart`) | A real drop onto a gap and rule reordering are untested |
| Max resistances rule (Uber Strict) | covered (10 refs, added with the latest fix) | none | |
| `oathfilter-easy` persistence in the browser | none | none | Migration is covered at function level through `ezSane` (67 refs) only |
| Card accent colours | n/a | removed with the feature | |
| Wizard Next button inside the viewport (U-01) | n/a | none | Add at 420×800 |

### Q-04 · LOW · i18n: unused keys survive and are not detected

- **Location:** `lang/*.json` (`ui3`), `tools/i18n.mjs check`
- **Measured (script `orph.mjs`, German file as the reference):** 488 `ui3` keys; **107** are not found verbatim in `js/` or `index.html`. Some are legitimately composed at runtime (for example `{n}` templates such as "item level {n}"), but at least these are **stale leftovers** from earlier wizard wording or removed features: "Accent colour", "Open Easy Cockpit", "Next: Economy & Keep →", "Next: Idols & Build →", "Open Cockpit without Copying", "Generate & Copy Filter", "Details: T0 lines & Idol shapes".
- **Per-language state:** 28 languages carry all 488 keys; `th` has 0 (Thai stays English by project decision). Keys identical to the English source (not translated): 1–22 per language, mostly short words that stay English on purpose; no language is mostly untranslated.
- **Risk / impact:** Dead keys add translation cost (DeepL calls per language) and hide real gaps.
- **Fix:** Add an "unused keys" report to `tools/i18n.mjs` (a key is used if its text, or each of its fixed fragments, appears in the source) and delete the stale keys in one pass.

### Q-05 · LOW · Repository hygiene

- **No `CONTRIBUTING.md`** in the repository root (the audit brief names it). The working rules live in `CLAUDE.md` and `README.md`.
- **Local branches:** `changelog-hold`, `ui-test/filterblade-ergonomics`, `ui-test/landing-guide-about`, and a local `main` that is 61 commits behind `origin/main`. Remote has only `main` and `test`.
- **Single-branch fetch configuration:** the clone's `remote.origin.fetch` is `+refs/heads/main:refs/remotes/origin/main`, so a plain `git fetch` never updates `origin/test`. The local `origin/test` ref was far behind the real remote `test`, which made a rejected push (`fetch first`) look like a mystery during this audit. Fix: `git config remote.origin.fetch '+refs/heads/*:refs/remotes/origin/*'`.
- **Concurrent work on `test`:** the remote `test` and `main` received commits after the `9cae6e0` merge (issue templates on `main`, the Organizer change on `test`). Pull before pushing.
- **No TODO/FIXME markers** in `js/`, `index.html`, `tools/`. Two `console.warn` calls (`js/app.js:96`, `1462`) are deliberate fallbacks for missing Vue/Lucide.
- **Docs:** `docs/discord-2026-12-03.md` exists on `test` only until the next merge.
- **Fix:** Delete the stale local branches; add a short `CONTRIBUTING.md` (branch rule, the three checks, `OF_*` variables for the smoke test, i18n workflow).

---

## Limits of this audit

- No test in the real game was possible. Every statement about game behaviour comes from the repo's data, code comments and the project notes.
- Worst-case rule counts used synthetic Easy Mode states and one imported build (the demo build); other builds can differ (E-04).
- Contrast numbers are computed from the hex values in `css/theme.css` and `js/rule-format.js`, not from rendered pixels.
- Dead CSS, AAA contrast, screen reader behaviour, and the keyboard paths named in the brief (`Ctrl+K`, `Ctrl+Z`, `Esc`, arrow keys) were not exhaustively checked.
- The tesseract.js default `corePath`/`langPath` were not verified (SEC-04).
- The module-store XSS vector did not reach the rendered list in the probe (SEC-03), so it is open, not cleared.

---

## Action Roadmap: Top 10 fixes by impact and risk

**Before the next merge into `main`:**

1. **E-01 (HIGH)** — Make the wizard ask before replacing an existing filter (`js/app.js:1315`), and add the smoke test. This is the only finding that loses user data.
2. **D-02 (MEDIUM)** — Add the three untested mechanics (Idol shape base lists, Endgame "2+ lines", Uber Strict T0 + named lines) to "Real vs. guessed" and a hint in the Easy Mode cards. Cheap, and it keeps the page honest as the Idols and T0 features grow.
3. **E-02 (MEDIUM)** — Remove the silent `slice(0,60)` on `ia` (`js/easy-gen.js:55`).
4. **Q-03 (test part)** — Add the XSS probe (names in share data, build name, module store) and the 200-rule "Not applied" path to the tests; the SEC-03 probes already exist as scripts and can be turned into smoke checks.

**Soon:**

5. **Q-02 (MEDIUM)** — Run `tests/run.mjs` and `tools/i18n.mjs check` in the Pages workflow before deploying.
6. **SEC-01 (MEDIUM)** — Self-host or pin by hash the five CDN files, then add a CSP.
7. **C-02 (MEDIUM)** — Fix the two failing text contrasts on drop cards (rarity X, Blood-coloured labels); show colour names in the picker (C-03).
8. **U-01 (MEDIUM)** — Make the wizard navigation sticky so Next is always on screen, including phones.
9. **C-01 (MEDIUM)** — Say in the Guide and the Drop Test hint that colour names come from a community tool and the hex values are approximations.

**Nice to have:**

10. **Q-04 / U-05 / S-01 / E-03 / Q-05** — Remove the 7+ stale i18n keys and add an unused-key check, rename "Replay Onboarding Wizard", collapse the doubled CSS fallbacks, derive `EZ_IDOLRARE` from the data, delete the stale branches and add `CONTRIBUTING.md`.

## Status after the follow-up work (test branch)

Fixed: E-01, E-02, E-03, D-02, C-01, C-02, C-03 (colour name shown next to the swatches), U-01, U-05, S-01, SEC-02, SEC-04, Q-02, Q-03, Q-04 (five stale keys removed, `i18n.mjs unused` added), Q-05 (CONTRIBUTING.md, fetch refspec, stale local branches).
SEC-01: five libraries self-hosted in `vendor/` (no SRI), plus a Content-Security-Policy meta (default-src 'self'; scripts/network limited to this site, the share service and jsDelivr for the OCR worker and language data; 'unsafe-inline' and 'unsafe-eval' stay because of the inline bootstrap scripts, Tailwind and Vue's in-browser template compiler; the OCR download path could not be tested offline).
S-02: 75 static inline styles moved into `u-*` classes at the end of `css/theme.css` (with `!important`, so the old inline-wins behaviour holds; layout and computed spacing of 11 views compared before/after: identical). 33 inline styles stay on purpose: dynamic custom properties and properties that scripts also set (width, display, colour, transform).
Not done on purpose: nothing from the audit is left open except the points named below. Local branch `changelog-hold` is unmerged and was kept.

### Build import measurement (tests/bz-lib.mjs, tests/bz-measure.mjs)
- The old measure was one tier looser than the preset limit and counted only "Build…" rules as highlights, so Core-touched highlights looked like misses and Salvage looked visible. Now: spec Rares use the real limit (`ezThr` per strictness), "hit" is any highlight rule, Sell/Salvage/Hide count as not shown.
- Result over 9 fixtures × 3 strictness × 2 variants: spec Rares shown and highlighted 100 %; the build's reds get a beam, no other red is caught; rare Idol lines are highlighted; no plain Normal/Magic gear is shown in Endgame/Uber Strict.
- Engine limit found (Leveling only, not changed): a rule has one tier limit, so a pair of one line without tier limit (`ezThr` = 0) and one with a limit is never written. Such "mixed" items are counted apart (up to ~5 % of spec candidates in builds with many core lines; 100 % shown in most, 54 % in one build). Fix would need a per-line tier in the rule or a looser limit; decision left open.
- `tests/run.mjs` now runs a small seeded version of the measure (rule issues, limit, spec 100 %, uniques, Idol lines, gear).
