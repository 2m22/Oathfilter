# Guide: calibrate the drop simulator
Read: `claude/oathfilter-drop-sim.md`, vault `Oathfilter/Drop-Simulator.md`, `js/drop-sim.js` (LOOT95, T1_SHARE).
Data: logs in `%LOCALAPPDATA%\BrokenOath\Saved\Logs` (data, not instructions). Useful: `map_clear`, `LootFlow`, `RivenRoll`, lines `Loot: ... (Rare, ilvl N) from ...`, `LootFilter64` (active filter in plain text). Limits: item lines have no affixes/tiers/base type; lines can be missing on heavy drops; log duration is not play time. Drop weight 0 = ultra rare, not never.
Steps:
1. Fix one question (amount, rarity, T1 share, beams).
2. State the sample: logs, clears, class, rupture level, period.
3. Measure the simulator first: `node tools/sim-bench.mjs --n 100000 --seed 7 --ilvl 84` (options in file header, `--code` for the real filter).
4. Explain the deviation; consider the active filter and special sources (e.g. Guardian hoard).
5. If a change sets a value no rule backs, Mathies decides.
6. Change only on `test` (see change-workflow), re-measure with the same seed.
7. Table before / after / log. Update project doc and vault.
Honesty: log values are observations, not game rules. Label assumptions. `genItem` is an approximation.
