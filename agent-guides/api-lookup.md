# Guide: Broken Oath API lookups
Base: https://api.playbrokenoath.com/v1/ (cache 300 s). Binding rules are in `AGENTS.md`.
Update rules (binding): `version.json` first; ladder max every 15 min, builds/meta max hourly, `game-data` only on a new `game_data.patch`; use ETag / `If-None-Match`.
Order: 1) `version.json` (build/patch, timestamps; do not hard-code refresh times). 2) Read project docs first (`claude/broken-oath-api-regeln.md`, `broken-oath-api.md`, `broken-oath-patches.md`). 3) Fetch only missing or disputed values.
Fetch individual files via `static/b<build>/<file>.json` (`game-data/<file>.json` may serve an old copy) or `?v=<data_hash>` from `game-data/index.json`. Check `game_build` and `generated_at` per file.
Big files (passive_tree ~816k chars, monsters, item_bases, uniques, affixes, skills, supports) need windowed reads; query by id, a few per call; positions shift every build; re-query cut-off values in the neighbouring window.
Live data: leagues from `leagues.json` (slugs `<season>-<sc|hc>-<trade|ssf>`). Always check build and `generated_at` of `meta/<league>.json`. Class names in `builds/<league>/<Class>.json` are capitalised (Warrior, Mage, Ranger, Necromancer, Paladin, Samurai); lowercase errors. Meta analysis: ladder first, then class files, then single heroes if needed; always name the sample size.
Pitfalls: stay at <=10-12 parallel requests per domain; archive fetches are unreliable per file; passive tree values have differed from patch notes (unverified since 17.11.2026): on conflict give both values; an empty `main_supports` in the ladder does not mean no supports (see hero file `build.skills`).
Sources: API applies to the reported build. Credit "Data: Broken Oath public API", not official.
