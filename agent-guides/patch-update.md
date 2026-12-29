# Guide: patch and data update
First clarify the meaning:
- "update API JSON files" = work up newer API files for project knowledge (docs), do NOT change the repo.
- "Oathfilter to patch X" = `data/game.json` on `test`.
Steps:
1. Read the vault and `claude/broken-oath-patches.md`.
2. API per `api-lookup.md`. Name both `version.json` and `game-data/index.json`; they can differ.
3. Local game files are authoritative. Check the folders, do not assume: under `...\steamapps\common\` there are `Broken Oath` and `Broken Oath Playtest`; use the main folder. Read the patch level from `BrokenOath\Data\Gameplay\changed_patch.json`. If the PC/folder is unreachable, say so and mark API-only results clearly.
4. Compare without writing: `node tools/import-gamefiles.mjs <Data-folder> --report <file.md>`. The importer reads only item_bases, uniques, affixes (incl. riven95, pen95, vowfx98) and stat_text; check scaling, core_ruptures, loot_tiers separately.
5. Do a real file diff; the API changelog compares against an old build. Values only in patch notes are unverified; on conflict give both values.
6. Only when ordered: `--write --build <N> --read <date>`, review "check by hand" entries, `DATA_BUILD` in `js/config.js`, `node tools/export-affix-db.mjs`, tests, i18n, commit on `test`.
7. Do not guess new filter features (types, MORE keys): ask Mathies for an in-game export.
8. Update the existing patch doc (no new file per patch) and the vault.
Report: versions with source, new/changed/removed, consequences for the filter, unverified items.
