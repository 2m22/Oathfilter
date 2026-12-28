# Bericht: API-Abgleich Broken Oath (Stand 2026-12-29, Branch `test`)

Keine Spieldaten von diesem Schritt geändert (kein `--write`). Geändert: `js/config.js` (`apiChecked`), `index.html` (eine Zeile `--color-ink-dim`), Skript, Test, `.gitignore`. Kein Push.

**Korrektur nach dem Merge mit `origin/test` (97d7310):** Die erste Fassung nannte die Spieldateien „Build 126“ und „alt“. Das war falsch. Sie gehören zu Patch 130 (Beleg in Abschnitt 5).

## Kurz
- Spieldateien, Repo und API stehen alle auf **Build 130**. Repo und Spieldateien sind inhaltlich gleich.
- Die API weicht trotz gleichem Build von beiden ab (Abschnitt 3).
- Konflikt API ↔ Spieldateien: nichts übernommen, nur dokumentiert (Auftrag Punkt 4).
- Neues Skript `tools/api-check.mjs` läuft; Test in `tests/run.mjs` ergänzt (ohne Netz).
- Offen: Der Beschluss „168 Reds entfernen“ in `bericht-api-import.md` passt nicht zu den Spieldateien (Abschnitt 5).

## 1. Stände

| Quelle | Build | Patch | Weitere Angaben |
|---|---:|---:|---|
| Spieldateien `Items/` (lokal) | 130 | 130 | Inhalt = Repo (Importer: 0 Änderungen). Neueste Datei: `uniques.json`, 2026-12-28 |
| Spieldatei `Gameplay/changed_patch.json` | – | 130 | geschrieben 2026-12-28 12:24, Feld `uniques` leer |
| Steam-Manifest Broken Oath (5452900) | buildid 27727692 | – | `LastUpdated` = 2026-12-28 11:25 UTC |
| Repo `js/config.js` `DATA_BUILD` | 130 | 130 | read 2026-12-28, `apiChecked` 130 (Stand von `origin/test`) |
| API `version.json` | 130 | 130 | `generated_at` 2026-12-28T22:58Z (beim 2. Lauf neuer Stand 23:03Z), `builds_pending` 0 |
| API `game-data/index.json` | 130 | 130 | hotfix 0, `build_pending` false, `data_hash` `6f5bff6f0c6fdc6b`, `data_set` `b89490f91c5667b0`, `changes_vs_build` 129 |

- `version.json` hat kein Hash-Feld. Der Hash steht in `index.json`; das Skript holt ihn von dort.
- `version.json` und `index.json` stimmen beim Lauf überein (beide 130).

## 2. Ablauf des Skripts
- `version.json`, dann `index.json` (ETag gesendet). Dateien `item_bases`, `uniques`, `affixes`, `stat_text` nur wegen neuem Hash (erster Lauf ohne Cache).
- Zweiter Lauf: Dateien nicht geladen, weil Hash, Build und Patch gleich blieben. `version.json` kam dabei neu (200, neuer `generated_at`, Server-Stand zwischen den Läufen); `index.json` blieb gleich.
- Lauf nach dem Merge: API 130 = Repo 130, „new: no“, keine Dateien geladen.
- Kein Ladder-, Build- oder Meta-Abruf.

## 3. Abgleich API mit Repo und Spieldateien (alle Build 130)
Nur Gear-Affixe; Idol- und Riven-Zeilen ausgenommen. Bei gleichen IDs stimmen die Namen überein (Namensabweichung 0).

| Bereich | API | Repo = lokal | Nur API | Nur Repo/lokal |
|---|---:|---:|---:|---:|
| Bases | 702 | 648 | 54 (z. B. `bow_10`, `bow_11`, `greatsword_13`) | 0 |
| Reds (Namen/Drop-Liste) | 402 | 510 | 60 (`p09_*`) | 168 (z. B. `brokkr_fang`, `u200_cinderstep_slippers`, `signet_of_the_lost_order_*`) |
| Gear-Affixe | 166 | 119 (Repo) / 136 (lokal inkl. Pen/Vow) | 88 (Repo) / 70 (lokal) (z. B. `phys_dmg_inc`, `phys_pen85_1h`) | 41 (Repo) / 40 (lokal) (z. B. `armour_local`, `evasion_local`) |

- Die 168 Reds fehlen nur in der API. In den Spieldateien von Patch 130 stehen sie alle. 149 davon haben kein Drop-Gewicht oder 0 (0 heißt laut Projektregel „ultra rare“, nicht „nie“). 118 sind `u200_*`.
- Warum die API sie weglässt, ist **unbestätigt**.
- Repo-Daten und lokale Spieldateien stimmen überein. Der Konflikt ist also API ↔ Spieldateien/Repo.

**Nicht vergleichbar** (API hat die Daten, Repo nicht im selben Format bzw. keine Textquelle): `stat_text` (Repo hat keine Textliste), Zeilentexte und Picker, Idol-Gruppen, Riven-Zeilen, Drop-Gewichte, Tiers, Primal-Flags, Chase.

## 4. Entscheidungen in diesem Lauf
- `data/game.json`: **nicht geändert** (Importer ohne `--write`: alle Abschnitte gleich; Konflikt zur API, also nichts übernehmen).
- `js/config.js`: `apiChecked` 130 (Entscheidung Mathies). `build` 130 kam mit dem Merge von `origin/test`. `tests/run.mjs` erwartet beide Werte.
- Importer-Check (Punkt 1): `Items/` = Repo-Inhalt, `changed_patch.json` = 130 = `DATA_BUILD`.
- Konflikt API ↔ Spieldateien: Spieldateien gelten, nichts übernommen.

## 5. Stand der Spieldateien (geklärt) und Folge
- Beleg: Die SHA-1-Werte aller 7 genutzten `Items/`-Dateien und von `changed_patch.json` (Patch 130) stimmen mit `_seal98.txt` derselben Installation überein. „Dateien überprüfen“ in Steam ist nicht nötig.
- Folge für `bericht-api-import.md`, Abschnitt 5: Punkt 1 (auf lokale Dateien mit Build 130 warten) ist erfüllt, der Importer zeigt 0 Änderungen. Punkt 3 (168 Reds entfernen, „die in Build 130 nicht mehr existieren“) beruht auf einer falschen Annahme. Nicht umsetzen, bevor Mathies neu entschieden hat.

## 6. Automatisierung (Entscheidung)
- Lokales Skript, **manuell gestartet**. Kein Worker, kein Zeitplan, keine Seitenanbindung.
- Begründung: Die Regeln verbieten Abrufe pro Besucher; die Seite nutzt die API nie zur Laufzeit. Ein Zeitplan bräuchte Dauerbetrieb oder den Worker (nicht angefasst). Ein Lauf pro Patch reicht. ETag hält Last klein.
- Das Skript schreibt nie in `data/`. Es schreibt nur `tools/.api-cache/state.json` (gitignored), und nur nach einem vollständigen Lauf. Bei Fehlern (Netz, HTTP, Format) bleibt der Cache unverändert.

Offen: In `bericht-api-import.md` (Commit 92fcbc5) steht als Entscheidung von Mathies „`version.json` einmal täglich“. Das braucht einen Zeitplan und widerspricht dem Auftrag „kein Zeitplan“. Umsetzung erst nach Klärung; das Skript läuft bis dahin manuell.

Aufruf:
```
node tools/api-check.mjs --data "C:\Program Files (x86)\Steam\steamapps\common\Broken Oath\BrokenOath\Data"
node tests/run.mjs
```

## 7. Status der offenen Punkte aus `bericht-datenpruefung.md` (Stand 2026-12-26)
Diese Datei wurde nicht geändert.

1. `DATA_BUILD` auf 126 anheben: **erledigt** (steht inzwischen auf 130).
2. `freeze_duration`-Zeile „Crack“: **offen**. Die Spieldatei `FreezeDuration.Inc` nennt nur „Chill and Freeze“ (erneut geprüft). Repo unverändert.
3. CRLF-Problem bei 2 Tests: **offen**, Ursache bestätigt: In einer LF-Kopie von `HEAD` bestehen alle 3879 Tests.
4. 20 Zeilen ohne Übersetzung: **nicht geprüft** in diesem Lauf (`tools/i18n.mjs check`: 0 Fehler, 730 Glossar-Hinweise).
5. Bases/Reds ohne Übersetzung: **nicht geprüft** in diesem Lauf.
6. Primal-Namen „(Primal)“: **nicht geprüft**.
7. Greatspear-Tags: **offen**. Der Importer meldet dieselben 6 Zeilen „check by hand“ (`greatspear_1`–`_6`).
8. Build-Label: **erledigt** (130 in Spieldateien, Repo und API).
9. Vault-Notiz „Spieldaten und Patches“: nicht mein Schritt (Prüfschritt).
10. Hash-Quelle für `index.json`: **erledigt**. `index.json` liefert `data_hash`; `version.json` hat keins.

## 8. Testlauf
- `node tests/run.mjs` nach dem Merge: **3877 bestanden, 2 fehlgeschlagen**. Beide bekannt (CRLF, Punkt 3):
  - `game.json keeps the importer layout` (Zeile ~1099)
  - `i18n-glossary.json matches the game words` (Zeile ~1160)
- Behoben in diesem Lauf: `Tailwind ink-dim equals --text-dim`. Commit f259d1a (Antigravity) hatte `--text-dim` auf `#96a4b5` gesetzt, Tailwind `--color-ink-dim` in `index.html` stand noch auf `#8491a1`. Auf Mathies' OK auf `#96a4b5` angepasst (eine Zeile).
- Neue API-Tests (5 Gruppen, ohne Netz): **alle bestanden** (304 sendet/behält ETag, 200 ersetzt, HTTP-/JSON-Fehler werfen, Format-Prüfung, Plan lädt nur bei Änderung, Vergleich Nur-API/Nur-Repo/Namen).
- `node tools/i18n.mjs check`: ui3 737 Keys, 28 Sprachen, **0 Fehler**.
- `node --check` auf `tools/api-check.mjs` und `tests/run.mjs`: ok.
