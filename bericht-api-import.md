# Bericht: Import der Broken-Oath-API in das Repo (nur Prüfung und Plan)

Stand: 2026-12-29, Branch `test`. Nur gelesen, kein Code geändert, kein Push.
Abrufe: 2026-12-29 (Repo-Stand Daten: Build 126, `js/config.js` `DATA_BUILD`).

## Kurz
- Die API ist auf **Build 130**, das Repo auf **Build 126** (vier Patches Abstand).
- Das API-Format (`schema: 2`) passt **nicht** zu `tools/import-gamefiles.mjs`. Der Importer liest `Mod` und `Mode`, die API liefert `Line` ohne `Mode`. Auf API-Daten würde er mit einem TypeError abbrechen (`m.Mod` ist undefined). Das ist aus dem Code abgeleitet, nicht ausgeführt.
- Direktimport ist also nicht möglich. Es braucht einen Adapter und eine Tabelle für die Stat-Namen.

## 1. API-Dateien und Felder

**version.json** (Abruf ok): `game_build` 130, `patch` "130", `game_data.patch` "130", `builds_published` true, `generated_at` 2026-12-28T22:58:00Z. ETag `W/"8041bd2b…"`.

**game-data/index.json** (Abruf ok): `game_build` 130, `patch` 130, `hotfix` 0, `build_pending` false, `game_data_updated_at` 2026-12-28T10:54:45Z, `data_hash` `6f5bff6f0c6fdc6b`, `data_set` `b89490f91c5667b0`. ETag `W/"c0aec1c7…"`. Laut `changes_vs_build` (gegen Build 129): uniques 231 Werte geändert, affixes 1 neu und 319 geändert, item_bases 210 geändert, affixes_riven 20 geändert, stat_text unverändert.

Genutzte Dateien (per `?v=data_hash` abgerufen, nicht vollständig in den Kontext geladen):

| Datei | Größe | Liste | Felder (Auswahl) | Beispiel (englisch) |
|---|---|---|---|---|
| affixes.json | 442 KB | `affixes[541]` | Id, Type (Prefix/Suffix), Group, BaseTags, ExcludeTags, Weight, Line{Stat, Types}, Tiers[{ILvl, ILvlMax, Min, Max, Name, Weight}], Fits, Of | `phys_dmg_inc`, Prefix, Weight 90, Tier ILvl 84, 38–42, Name "Earthsplitter's" |
| uniques.json | 503 KB | `uniques[402]` | Id, Name, BaseId, Level, DropWeight, Mods[{Min, Max, Role, Line{Stat, V, Tags/Rule/Args…}, Text, Grow}], Chase (73), Signature (40), Primal (1), PrimalMark (11) | `windwhisper`, "Windwhisper", BaseId `hunters_quiver`, Level 12, DropWeight 60, Text "(55 to 71)% increased Damage with Bow Skills" |
| item_bases.json | 405 KB | `bases[702]` | Id, Name, Slot, Class, TypeName, Level, Tags, Width, Height, DamageMin/Max, Implicits, DropWeight; oben zusätzlich Hands, WeaponFamilies | `bow_2`, "Ashwood Shortbow", Level 4 |
| affixes_riven.json | 50 KB | `affixes[119]` | Id `riven95_…`, Of (Gear-Id), Line, Tiers (Weight 1000) | `riven95_phys_dmg_inc`, Of `phys_dmg_inc` |
| stat_text.json | 74 KB | `texts[492]` | Key, Text, Negative | Key `Life.Flat`, Text "+{v} to maximum Life" |

Weitere Hinweise:
- Die Pen-/Vow-Zeilen (`fire_pen95_1h`, `vow_effect98` usw.) stehen jetzt in `affixes.json`. Eine eigene Datei gibt es nicht mehr. Der Importer liest aber `affixes_pen95.json` und `affixes_vowfx98.json`.
- Idol-Affixe stehen ebenfalls in `affixes.json` (256 Einträge, z. B. `idol_life_s`).
- Die Index-Notiz sagt: `Mod` und Stat-Namen im alten Format sind entfallen. `switches.json` ist leer.
- **Textquelle:** `stat_text` hat 492 Schlüssel im Format `Stat.Mode`. Keiner der 43 `Line.Stat`-Namen aus `affixes.json` findet dort einen Treffer (0 von 43, z. B. `damage_inc`, `crit_chance_inc`). Für neue Affixzeilen gibt es also keine automatische Textquelle. Nur `uniques.json` liefert einen englischen Text (`Mods[].Text`).
- Unbestätigt: Ich habe `?v=data_hash` benutzt (200 OK). Ob die API `data_set` als Parameter erwartet, habe ich nicht getestet.

Abrufe (alle sequenziell, User-Agent `generic-client/1.0`, kein Login): version.json 2× (1× Wiederholung, weil die erste Antwort nicht dekodiert war), index.json 1× HEAD und 1× GET, 5 Datendateien je 1× GET. Die Rohdateien liegen in `%TEMP%` (`bo_*.json`), nicht im Repo.

## 2. Abgleich mit data/game.json (Build 126)

| Bereich | data/game.json | API Build 130 | Abweichung |
|---|---:|---:|---|
| Bases (Namen) | 648 | 702 | 0 nur im Repo, 54 nur in der API (z. B. `bow_10`, `bow_11`, `greataxe_8`–`_11`) |
| Reds (Namen, Drop-Liste) | 510 | 402 | 168 nur im Repo (z. B. `brokkr_fang`, `u200_cinderstep_slippers`, `*_primal`), 60 nur in der API (`p09_*`) |
| Gear-Affixe | 119 (inkl. Pen/Vow) | 285 (ohne Idol/Riven) | 41 nur im Repo (z. B. `armour_local`, `fire_spell_added`), 207 nur in der API (z. B. `phys_dmg_inc`, `phys_pen85_1h`) |
| Idol-Gruppen / Idol-Affixe | 53 Gruppen | 256 Affixe | Gruppenlogik nicht verglichen (unbestätigt) |
| Riven | 71 Zeilen | 119 Einträge | Zuordnung nicht verglichen (unbestätigt) |
| Chase-Reds | 71 | 73 | |
| Primal | 34 (Liste) | 1 Flag, 11 `PrimalMark` | Bedeutung der Flags unklar (unbestätigt) |

Einordnung:
- Die Differenzen mischen Patch-Änderungen (126 → 130) mit Namens- und Formatänderungen. Ob die 168 Reds nur im Repo fehlen, weil die API sie entfernt hat, oder weil sie in Build 126 nie drin waren, ist **unbestätigt**. Die Index-Angabe „0 added / 0 removed“ bezieht sich nur auf Build 129.
- Beispiel: Windwhisper hat DropWeight 60 in der API und `w` 80 im Repo. Ob das eine Patch-Änderung ist, ist **unbestätigt**.
- Ohne Stat-Mapping (siehe unten) kann die Gleichheit der Reds- und Affix-Werte nicht vollständig geprüft werden.

Format-Blocker:
- `Mod` fehlt, `Mode` fehlt. Das Repo nutzt `stats` als `Stat.Mode` (z. B. `Projectiles.Flat, CritChance.Inc`), die API `Line.Stat` (z. B. `damage_inc`). Für die Umrechnung gibt es keine Tabelle.
- Gleich geblieben sind die Felder Id, Name, Level, Tags, Slot, Class, Group, BaseTags, ExcludeTags, Weight, Tiers (ILvl, Min, Max, Weight), Chase, Primal, Signature, Riven-`Of`.
- `tests/run.mjs` (ab Zeile 1099) prüft fest 648 Bases, 461 droppable, 510 Reds, 325 Affixe und `source.build === DATA_BUILD.build`. Jeder Import mit anderen Zahlen braucht also bewusst angepasste Testwerte.

## 3. Plan für tools/import-api-data.mjs (noch nicht umgesetzt)

1. **Abruf:** `version.json` mit ETag. Vergleich `game_build` und `patch` mit `DATA_BUILD.build` in `js/config.js`. Gleich: Ende, kein Abruf von `game-data`. Neu: `index.json` (ETag), dann nur die fünf Dateien `affixes`, `uniques`, `item_bases`, `stat_text`, `affixes_riven` mit `?v=data_hash`. Ein Abruf höchstens einmal pro Patch.
2. **Adapter:** API-Form in die Form umwandeln, die der Importer erwartet (`Line` → `Mod` mit `Stat` und `Mode`). Das Mode-Mapping steht in einer handgepflegten Tabelle (z. B. `tools/api-stat-map.json`). Unbekannte Stat-Namen **brechen den Import ab**, nichts wird geraten.
3. **Wiederverwendet:**
   - aus `game-json-format.mjs`: `fmtGame` unverändert;
   - aus `import-gamefiles.mjs`: die Abschnittslogik (`keepOrder`, `diffList`, `counts`, der Bericht mit „check by hand“). Dafür muss die Logik aus dem Skript in ein Modul ausgelagert werden. Das ist eine Code-Änderung und braucht ein OK.
4. **Schreiben:** `data/game.json` mit `fmtGame`, `source` mit Build, Lesedatum, Dateiliste und „A fan project, not official data.“. Außerdem `DATA_BUILD` in `js/config.js` (build, source, read, apiChecked). Die Ausgabe wird zuerst in eine Temp-Datei geschrieben und erst nach allen Prüfungen umbenannt.
5. **Handgepflegte Werte bleiben:** Zeilentexte und Picker-Zeilen, Gruppierung der Bases, Reihenfolge der Listen, Idol-Gruppen und Tierangaben, Chase-/Primal-Listen, Anzahl der Stat-Schlüssel pro Red. Neue IDs bekommen einen Platzhalter und stehen unter „check by hand“. Für neue Affixe gibt es keinen automatischen Text (siehe Abschnitt 1).
6. **build_pending und unvollständige Daten:**
   - `build_pending: true` oder ein Build-Stand, der nicht zu `version.json` passt: nichts schreiben, Exit-Code ungleich 0, Bericht ausgeben.
   - Fehlende Datei, Parse-Fehler, leere `Tiers`, doppelte Ids: Abbruch, nichts schreiben.
   - Mehr als eine feste Schwelle an Abweichungen (z. B. Bases oder Reds) ohne Schalter `--accept`: Abbruch mit Bericht.
7. **Prüfung:** `node tests/run.mjs` mit angepassten Testzahlen; Syntax-Check der neuen Dateien. `export-affix-db.mjs` ist nicht Teil des Imports.
8. **Commit:** nicht automatisch. Mathies prüft den Diff, danach Commit auf `test`. Kein Push ohne OK.

## 4. Automatisierung

**A. GitHub Action mit Zeitplan (`schedule`)**
- Vorteile: läuft ohne den PC von Mathies; Abruf vom Runner, nicht pro Besucher.
- Nachteile: Geplante Workflows laufen nur vom Standardbranch `main`. Der Workflow müsste also erst auf `main` (nur per „merge“). Ein Commit der Action auf `main` verletzt die Regel „main nie von Agenten“. `.github/` ist für Agenten gesperrt (`.agents/FILE_OWNERSHIP.md`). Die Action bräuchte Schreibrechte auf das Repo. Außerdem setzt GitHub geplante Workflows in öffentlichen Repos nach längerer Inaktivität aus (GitHub-Verhalten, im Repo nicht geprüft).

**B. Windows-Aufgabenplanung auf dem PC von Mathies**
- Vorteile: liest die lokalen Spieldateien wie bisher; kein Schreibrecht für einen Runner nötig; Commit und Push bleiben bei Mathies. Passt zu den Regeln.
- Nachteile: Der PC muss laufen. Die Aufgabe braucht einen lokalen Node-Aufruf und Pfade.

**Empfehlung: B.** Stufe 1 ist nur der Vergleich `version.json` gegen `DATA_BUILD` mit Bericht. Stufe 2 (Import in die Arbeitskopie) läuft erst nach dem Plan aus Abschnitt 3. Commit nur nach OK von Mathies. A nur, wenn Mathies einen Push-Workflow ausdrücklich will.

## 5. Entscheidungen (Mathies, 2026-12-29)
1. **Warten auf lokale Dateien.** Der Import von Build 130 startet erst, wenn die lokalen Spieldateien (Build 130 oder neuer) vorliegen. Vorher wird nichts importiert. Prüfen zuerst, ob die lokalen Dateien noch das `Mod`/`Mode`-Format haben: Dann braucht es keinen API-Adapter, nur den Importer selbst.
2. **Repo-Form `Stat.Mode` mit Mapping-Tabelle.** Die API-Namen werden nicht übernommen, `js/catalog.js` bleibt unverändert.
3. **168 Reds entfernen**, die in Build 130 nicht mehr existieren. Das passiert erst beim Import (Punkt 1), nicht vorher.
4. **Automatisierung: Windows-Aufgabe (Empfehlung B), Übergabe an Claude.** Keine GitHub Action.
5. **Prüfintervall:** `version.json` einmal täglich. Ladder und Builds werden nicht abgefragt.
6. **Cache-Ort:** Rohdaten in `%TEMP%`, nicht im Repo.

Nächster Schritt: Code (`tools/import-api-data.mjs` bzw. Adapter, Stat-Tabelle, Testzahlen) nur nach OK laut CLAUDE.md, und erst, wenn die lokalen Dateien da sind.
