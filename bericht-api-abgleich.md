# Bericht: API-Abgleich Broken Oath (Stand 2026-12-29, Branch `test`)

Keine Daten geändert (`data/game.json` unverändert, kein `--write`). Geändert: `js/config.js` (`apiChecked` 130), `index.html` (eine Zeile `--color-ink-dim`), Skript, Test, `.gitignore`. Kein Push.

## Kurz
- Lokale Spieldateien (`Items/`) = Repo-Daten, **Build 126**. Die API liefert **Build 130**. Zwischen API und Spieldateien gibt es echte Abweichungen (Abschnitt 3).
- Konflikt API ↔ Spieldateien: nichts übernommen, nur dokumentiert (Auftrag Punkt 4).
- Neues Skript `tools/api-check.mjs` läuft; Test in `tests/run.mjs` ergänzt (ohne Netz).
- Offen: Ob die lokalen Spieldateien zum aktuellen Spielstand passen (Abschnitt 5).

## 1. Stände

| Quelle | Build | Patch | Weitere Angaben |
|---|---:|---:|---|
| Spieldateien `Items/` (lokal) | 126 (Inhalt) | – | Inhalt = Repo (Importer: 0 Änderungen). Dateidatum höchstens 2026-12-22 |
| Spieldatei `Gameplay/changed_patch.json` | – | 130 | geschrieben 2026-12-28 12:24, Feld `uniques` leer |
| Steam-Manifest Broken Oath (5452900) | buildid 27727692 | – | `LastUpdated` = 2026-12-28 ca. 11:17 UTC |
| Repo `js/config.js` `DATA_BUILD` | 126 | – | read 2026-12-26, `apiChecked` 126 |
| API `version.json` | 130 | 130 | `generated_at` 2026-12-28T22:58Z (beim 2. Lauf neuer Stand 23:03Z), `builds_pending` 0 |
| API `game-data/index.json` | 130 | 130 | hotfix 0, `build_pending` false, `data_hash` `6f5bff6f0c6fdc6b`, `data_set` `b89490f91c5667b0`, `changes_vs_build` 129 |

- `version.json` hat kein Hash-Feld. Der Hash steht in `index.json`; das Skript holt ihn von dort.
- `version.json` und `index.json` stimmen beim Lauf überein (beide 130).

## 2. Ablauf des Skripts (einmal ausgeführt)
- `version.json`, dann `index.json` (ETag gesendet). Dateien `item_bases`, `uniques`, `affixes`, `stat_text` nur wegen neuem Hash (erster Lauf ohne Cache).
- Zweiter Lauf: Dateien nicht geladen, weil Hash, Build und Patch gleich blieben. `version.json` kam dabei neu (200, neuer `generated_at`, Server-Stand zwischen den Läufen); `index.json` blieb gleich.
- Kein Ladder-, Build- oder Meta-Abruf.

## 3. Abgleich API (130) mit Repo und Spieldateien (126)
Nur Gear-Affixe; Idol- und Riven-Zeilen ausgenommen. Bei gleichen IDs stimmen die Namen überein (Namensabweichung 0).

| Bereich | API | Repo = lokal | Nur API | Nur Repo/lokal |
|---|---:|---:|---:|---:|
| Bases | 702 | 648 | 54 (z. B. `bow_10`, `bow_11`, `greatsword_13`) | 0 |
| Reds (Namen/Drop-Liste) | 402 | 510 | 60 (`p09_*`) | 168 (z. B. `brokkr_fang`, `u200_cinderstep_slippers`, `signet_of_the_lost_order_*`) |
| Gear-Affixe | 166 | 119 (Repo) / 136 (lokal inkl. Pen/Vow) | 88 (Repo) / 70 (lokal) (z. B. `phys_dmg_inc`, `phys_pen85_1h`) | 41 (Repo) / 40 (lokal) (z. B. `armour_local`, `evasion_local`) |

- Ob die 168 Reds und 40 Affixe in Build 130 entfernt oder umbenannt sind, ist **unbestätigt**. Die API nennt das nicht.
- Repo-Daten und lokale Spieldateien stimmen überein. Der Konflikt ist also API ↔ Spieldateien/Repo.

**Nicht vergleichbar** (API hat die Daten, Repo nicht im selben Format bzw. keine Textquelle): `stat_text` (Repo hat keine Textliste), Zeilentexte und Picker, Idol-Gruppen, Riven-Zeilen, Drop-Gewichte, Tiers, Primal-Flags, Chase.

## 4. Entscheidungen in diesem Lauf
- `data/game.json`: **nicht geändert** (Importer ohne `--write`: alle Abschnitte gleich; Konflikt zur API, also nichts übernehmen).
- `js/config.js` `apiChecked`: **auf 130 gesetzt** (Entscheidung Mathies). Die API wurde gegen Build 130 geprüft. `DATA_BUILD.build` bleibt 126, weil die Daten nicht geändert wurden. `tests/run.mjs` erwartet jetzt 130.
- Importer-Check (Punkt 1): `Items/` = Repo-Inhalt, Gameplay-Patch 130 laut `changed_patch.json`. Das passt nicht zusammen, siehe 5.
- Abweichung Daten ↔ API: Mathies hat die Entscheidung zu Datenstand und Quelle an den Prüfschritt (Claude) weitergegeben. Bis dahin bleibt Build 126 im Repo.

## 5. Ungeklärt: Spieldateien vs. Spielstand
- Steam-Manifest: Hauptspiel am 2026-12-28 aktualisiert. Die Datei `Items/*.json` hat aber Dateidatum ≤ 2026-12-22, und ihr Inhalt entspricht Build 126. Der Ordner `Items/` selbst wurde am 2026-12-28 12:25 geändert.
- Ob `Items/` nach dem Update noch alt ist oder das Update die Items nicht betroffen hat, ist **unbestätigt**. Klärung nur über das Spiel (Steam „Dateien überprüfen“ oder Mathies' Prüfung), nicht aus den Dateien allein.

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

1. `DATA_BUILD` auf 126 anheben: **erledigt** (`js/config.js` steht auf 126; `apiChecked` jetzt 130).
2. `freeze_duration`-Zeile „Crack“: **offen**. Die Spieldatei `FreezeDuration.Inc` nennt nur „Chill and Freeze“ (erneut geprüft). Repo unverändert.
3. CRLF-Problem bei 2 Tests: **offen**. Im Lauf fehlgeschlagen: `game.json`-Layout (Zeile ~1099) und `i18n-glossary.json` (~1160). Ursache wie im Bericht (Arbeitskopie CRLF). Nicht behoben.
4. 20 Zeilen ohne Übersetzung: **nicht geprüft** in diesem Lauf (`tools/i18n.mjs check`: 0 Fehler, 730 Glossar-Hinweise).
5. Bases/Reds ohne Übersetzung: **nicht geprüft** in diesem Lauf.
6. Primal-Namen „(Primal)“: **nicht geprüft**.
7. Greatspear-Tags: **offen**. Der Importer meldet dieselben 6 Zeilen „check by hand“ (`greatspear_1`–`_6`).
8. Build-Label: **erledigt** für `js/config.js` (126). Der Gameplay-Patch ist inzwischen 130 (siehe 5).
9. Vault-Notiz „Spieldaten und Patches“: nicht mein Schritt (Prüfschritt).
10. Hash-Quelle für `index.json`: **erledigt**. `index.json` liefert `data_hash`; `version.json` hat keins.

## 8. Testlauf
- `node tests/run.mjs`: **3877 bestanden, 2 fehlgeschlagen**. Beide bekannt (CRLF, Punkt 3):
  - `game.json keeps the importer layout` (Zeile ~1099)
  - `i18n-glossary.json matches the game words` (Zeile ~1160)
- Behoben in diesem Lauf: `Tailwind ink-dim equals --text-dim`. Commit f259d1a (Antigravity) hatte `--text-dim` auf `#96a4b5` gesetzt, Tailwind `--color-ink-dim` in `index.html` stand noch auf `#8491a1`. Auf Mathies' OK auf `#96a4b5` angepasst (eine Zeile).
- Neue API-Tests (5 Gruppen, ohne Netz): **alle bestanden** (304 sendet/behält ETag, 200 ersetzt, HTTP-/JSON-Fehler werfen, Format-Prüfung, Plan lädt nur bei Änderung, Vergleich Nur-API/Nur-Repo/Namen).
- `node tools/i18n.mjs check`: ui3 737 Keys, 28 Sprachen, **0 Fehler**.
- `node --check` auf `tools/api-check.mjs` und `tests/run.mjs`: ok.
