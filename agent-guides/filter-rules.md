# Guide: BOFILTER codes and filter rules
Source of truth: `js/rule-format.js`, `js/rule-match.js`, `js/presets.js` (branch `test`), `claude/oathfilter-aktuell.md`. `claude/oathfilter-json-referenz.md` is partly outdated.
Never decode by hand: `node -e` with `import('./js/filter-engine.js')`: `decode(code)` -> `{filter,notes,warn}`, `encode(filter)`, `rulesIssues(filter.rules)`. Decode and check every code you build before output.
Format: `BOFILTER:1,<preset>|on,type,rarity,level,line,action,colour,quality,count,sound[,3:<MORE>]`, custom filter = -1.
- rarity: 0 Any, 1 N, 2 M, 3 N+M, 4 R, 5 R+U
- action: 0 Hide, 1 Show, 2 Highlight, 3 +Beam, 4 Sell, 5 Salvage (unverified)
- t: 1-5 tier, 6 = T0 lines (Riven)
- limits: a 12, b 12, rn 12, na 6 (named affixes, bases, reds, not-these affixes; `MAXL` in `js/config.js`; a=12 per Mathies, patch 87 had 6, unconfirmed in game files); 200 rules, rule 201 is silently cut by the game
Pitfalls:
- Topmost matching rule wins.
- Never Hide/Sell with rarity 0 on gear.
- With `a=`, t, n, an, all count only over the named lines; quality and count apply to the whole item.
- Top roll = T1, Good = T1/T2.
- `nb`/`nr` never with `all`/`an`.
- Idols: only type 14. Gems: only type 17 with rarity Any and no condition.
- Never Sell on type 33. Whether Hide works on Dwarven Runes is documented contradictorily.
- Put Hide/Sell at the end of the filter, protect Rare Ashen/Gnome-made above.
- No filter, rule or author names in the code. Pass unknown values through unchanged.
Answer: short, one plain-language line per rule, problems first. Mark unverified game behaviour (list: vault "Offene Punkte"). If Mathies tested something in game, his result beats code comments; record it.
