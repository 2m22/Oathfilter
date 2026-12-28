# Vergleich der Tiefenprüfungen Oathfilter

Stand: 2026-12-29. Verglichen: `bericht-tiefenpruefung-agy.md` (Stand `ed0e8af`) und `bericht-tiefenpruefung-claude.md` (Stand `029a092`).

> **Hinweis zur Vollständigkeit & Unabhängigkeit:** Beide Berichte sind vollständig vorhanden. `bericht-tiefenpruefung-agy.md` wurde jedoch laut eigenem Vermerk ebenfalls von Claude (Opus 5.6) fertiggestellt, nachdem Antigravity vor dem ersten Befund abgebrochen war. Es handelt sich daher nicht um zwei Meinungen unterschiedlicher Modelle. Beide Berichte wurden hier gleich behandelt.

---

## 1. Übereinstimmende Befunde

### Skills
- Die 9 Projekt-Skills (`oathfilter-*`, `bofilter-regeln`, `broken-oath-*`) passen am besten; deren Inhalte wurden in beiden Berichten **nicht geprüft**.
- `ecc` (v2.2.3: 328 Skills, 99 Befehle, 72 Agents) verursacht den größten Kontext-Overhead; die Skill-Liste wird gekürzt, auch Projekt-Skill-Beschreibungen werden abgeschnitten.
- Starke Überschneidungen bei Code-Review, Fehlersuche, TDD und kleinen Änderungen; pro Aufgabe sollte ein Skill festgelegt werden.

### Plugins, Erweiterungen, MCP
- Global sind die 6 Plugins `mattpocock-skills`, `ecc`, `andrej-karpathy-skills`, `ponytail`, `caveman`, `superpowers` aktiv; Herkunft weiterer sichtbarer Plugins ist **nicht geprüft**.
- `ecc` sollte nur für dieses Projekt abgeschaltet werden (nicht global löschen).
- Verhaltens-Plugins (`superpowers` mit „1% chance“ vs. `ponytail`/`caveman` minimal) überlagern sich.
- Nicht angemeldete MCP-Server (`engineering`, Google Calendar) abschalten.
- Playwright fehlt lokal (`node tests/ui-smoke.mjs` liefert Exit 2).

### Projektverbesserungen
- **Copy nach Filter-Load (H3 / 3.1 / 3.7):** `js/app.js` lässt Easy Mode aktiv, „Copy“ exportiert die Easy-Vorschau statt des geladenen Filters.
- **UI-Tests:** Laufen weder lokal (ohne Playwright) noch in CI (`pages.yml` führt nur `run.mjs` und `i18n.mjs check` aus).
- **Zeilenenden:** Keine `.gitattributes`, `core.autocrlf=true` führt zu 2 dauerhaft fehlgeschlagenen Tests in `tests/run.mjs` auf Windows (LF-Kopie grün).
- **Deploy (`pages.yml`):** Prüft nur den gepushten Branch, veröffentlicht aber `origin/main` und `origin/test`; interne Dateien (`AGENTS.md`, `CLAUDE.md`, `.claude/`, `tests/`, `tools/`, `bericht-*.md`) werden mit ausgeliefert (kein Geheimnis-Leck, aber unnötig).
- **Regel-Check (H1):** `covers()` meldet Runen (Typ 33) und Gems (Typ 17) fälschlich als von „Any gear“ verdeckt.
- **Screenshot-Prüfung (H2):** `js/drop-check.js` ignoriert mehrere Bedingungen.
- **i18n-Check:** `tools/i18n.mjs check` vergleicht nur gegen `de.json`; neue Texte, die überall fehlen (z. B. Neon-Tooltip), fallen nicht auf.
- **Affix-Limit:** Widerspruch zwischen 6 (`README.md`, `CHANGELOG.md`, `ed0e8af`) und 12 (`js/config.js` ab `c96dbf1`); Verhalten im Spiel **ungeprüft**.
- **Lucide-Größe:** `vendor/lucide-1.77.0.min.js` (499 KB unkomprimiert / 118 KB komprimiert) für ~18 fest genannte Symbole.
- **`js/app.js`:** Mit 1619 Zeilen / 174 KB (64 Zeilen >300 Zeichen) zu groß und kollisionsanfällig; schrittweise auslagern (z. B. Share ab `:858`).

### Workflows und Zusammenarbeit
- Regel-Widersprüche bei Vault-Pflege (`FILE_OWNERSHIP.md` vs. `antigravity-rolle.md`), OK vor Änderungen (`CLAUDE.md` vs. `AGENTS.md`) und Mobil (`AGENTS.md` vs. 420px-Test/`48e8176`).
- Reservierungen veralten und schützen nicht; T-001 liegt laut `CURRENT_WORK.md` bei Antigravity (seit 28.12.), laut `TASK_BOARD.md` als `READY` bei Claude.
- `statistik.jsonl` zeigt viele Nachbesserungen; Token-Zählweisen zwischen Claude und Gemini sind **nicht direkt vergleichbar** (Cache ungeprüft).
- `ui-i18n-auditor.md` ist veraltet (beschreibt CDN statt `vendor/`).

---

## 2. Widersprüche und unterschiedliche Einschätzungen

| Thema | Claude (`bericht-tiefenpruefung-claude.md`) | Antigravity (`bericht-tiefenpruefung-agy.md`) | Beleg | Was Mathies entscheiden muss |
|---|---|---|---|---|
| **H3 / Copy-Bug** | Im Browser nachgestellt (Import: 22 statt 1 Regel kopiert); Share-Link als Vermutung. | Nur am Code geprüft (`js/app.js:1081`, `:643`), nicht im Browser. | `js/app.js:541`, `:643`, `:1081` | Nichts strittig zur Ursache; Freigabe für Fix. |
| **UI-Test-Status** | Zusätzlich über npx-Cache + Browser 1260 ausgeführt (835 bestanden, 13 fehlgeschlagen wg. Neon-Icon ohne Lucide). | Nur normaler Aufruf (Exit 2, Playwright fehlt), nicht weiter getestet. | `index.html:64`, Commit `875fbd4` | Playwright lokal fest installieren? |
| **Neon-Icon ohne Lucide** | Als konkreter Fehler benannt (13 UI-Test-Fehler). | Nicht erwähnt (nur fehlende Übersetzung „Neon“ / Tooltip). | `index.html:64`, `js/app.js:26` | Freigabe für Fix (`li()` nutzen + Texte in `ui3`). |
| **Deploy-Blocker (`main`/`test`)** | Nennt nur ungeprüftes Mitveröffentlichen von `test`. | Nennt zusätzlich Abbruch eines laufenden `main`-Deploys durch roten `test`-Push (`concurrency`-Gruppe `pages`). | `.github/workflows/pages.yml:11-13`, `:36-38` | Beide Branches in `check` testen und `pages`-Abbruch verhindern? |
| **Umgang mit internen Dateien im Deploy** | Allowlist in `pages.yml` (`index.html`, `css`, `js`, ...). | `.gitattributes` mit `export-ignore` (`git archive`). | `pages.yml:36-43` | Allowlist oder `export-ignore`? (`CHANGELOG.md` muss bleiben.) |
| **Rolle von `superpowers` / `caveman`** | `superpowers`, `caveman`, `ponytail` behalten; Widerspruch per Satz in `AGENTS.md` klären. | Für Hub-Läufe reicht `ponytail` plus `AGENTS.md`. | Start-Hooks (~11,4 KB) | Welche Verhaltens-Plugins für dieses Projekt aktiv bleiben sollen. |
| **ECC-Größe / -Umfang** | ~101.000 Zeichen Skill- + ~15.000 Zeichen Agent-Beschreibungen. | ~98.500 Zeichen Skill-Beschreibungen (~25.000 Tokens bei voller Länge). | `installed_plugins.json` | ECC projektbezogen abschalten? (Abweichung ist nur Messbasis.) |
| **Subagent `engine-measurer`** | Nennt veraltete Stichprobe (`n=2..20` aus Zeit mit Limit 6). | Nennt Scheitern auf Windows wegen `tests/bz-measure.mjs` (`C:\C:\Users\...`). | `tests/bz-measure.mjs:13` | Beide Punkte bei Freigabe von `.claude/`/`tests/` mitbereinigen. |
| **CI-Hinweis in Doku** | Nicht erwähnt. | Widerspruch `CONTRIBUTING.md:18` („nicht in CI“) vs. `pages.yml:23-24` (2 Checks laufen). | `CONTRIBUTING.md:18`, `pages.yml` | Doku an Ist-Stand angleichen. |
| **Nachbesserungsquote** | Aufgeschlüsselt nach Modell (Opus 8/9, Haiku 0/7, Sonnet 0/2, Helium 0/10, Neon 4/4, Carbon 2/2). | Summiert nach Agent (Claude-Code 8/17, Antigravity 6/15). | `tools/oathfilter-hub/statistik.jsonl` | Nur unterschiedliche Aggregation; Cache-Zählung offen. |

---

## 3. Befunde, die nur einer der beiden hat

### Nur in `bericht-tiefenpruefung-agy.md`
- **1.1:** Antigravity hat keinen Projekt-Skill (nur 20 mitgelieferte in `~/.gemini/antigravity-cli/builtin/skills`).
- **2.5:** Kein weiteres Plugin für Übersetzungen nötig (`tools/i18n.mjs` reicht).
- **3.3:** `tests/bz-measure.mjs:13` bricht auf Windows ab (`new URL(...).pathname` statt `fileURLToPath`).
- **3.8–3.10:** Offene Punkte aus `bericht-logik.md`: M3 (7 Affixe mit `n=2` geteilt), M4 (`shPreview` bei 0 Regeln / `rs[0].id`), M5 (unlesbarer Filter ohne Backup ersetzt).
- **3.13:** Konkrete deutsche Übersetzungsfehler (`Any affix` = „Beliebiges Suffix“, `Shadowed` = „Regel mit Schatten“, `Highlights` = „Höhepunkte“).
- **3.15:** Tab-Taste in Schnellsuche (`js/quick-search.js:34`) unterdrückt Tab statt Fokus weiterzugeben.
- **4.1–4.3:** Hub nennt falschen Abbruchgrund (`deniedCommand()` in `server.js` meldet `node of.js start` statt `read_file` auf Vault `Start.md`); Vault-Leseregel widerspricht `AGY_ALLOW`; `tools/i18n.mjs check` fehlt in `AGY_ALLOW`.
- **4.6:** Parallele Läufe teilen sich einen Arbeitsordner (3 Dateien änderten sich während der Prüfung); Vorschlag `git worktree`.

### Nur in `bericht-tiefenpruefung-claude.md`
- **1.4:** Fremdprojekt-Skills aktiv (`pa-spielcode-aendern`, `pa-modul-release`, `pa-pixel-monsters`, `pa-log-pflegen`, `pa-tests-und-fps`, `pa-sparsam`).
- **2.2:** ECC hat 28 Hook-Gruppen (10 vor Werkzeugaufrufen, 8 beim Stoppen) und blendet Sitzungs-Zusammenfassungen ein (schlecht für unabhängige Zweitprüfung).
- **2.4:** ECC-Agents mit „MUST BE USED“ kollidieren mit der Haiku-Regel in `CLAUDE.md`.
- **2.5:** Weitere MCP-Befunde: Supabase verbunden (Projekt nutzt D1), Cloudflare Developer Platform meldet „DEPRECATED“, `chrome-devtools` doppelt zu `playwright`, `agent-hub` konkurriert mit `.agents/`/`of.js`.
- **3.3:** Neon-Icon fehlt ohne Lucide (`index.html:64`, erklärt alle 13 UI-Test-Fehler).
- **3.7:** Offene Punkte aus `bericht-module.md`: `chase-p87` trifft nie, `trash-leveling`-Text invertiert, `pos` ohne Wirkung.
- **3.8:** `document.documentElement.lang` bleibt nach Sprachwechsel auf `en`.
- **3.13:** Content-Security-Policy (`index.html:7`) weit offen (`'unsafe-inline'`, `'unsafe-eval'`, `cdn.jsdelivr.net`).
- **3.14:** `tests/run.mjs` (1658 Zeilen) testet teils Quelltext statt Verhalten.
- **4.2, 4.5, 4.7:** `of.js` prüft Reservierungen beim Commit nicht und hat Konflikt-Lücke bei gleicher Task-ID; `CLAUDE.md`/`AGENTS.md` fehlen in der Sperrliste; Git-Autor ist fast immer „Mathies“, doppeltes `agy: agy:` in `45d808e`.
- **4.4, 4.9:** Vorgemerkte Änderung in `js/app.js` nicht gefunden (vermutlich in `45d808e`); 5 unversionierte Dateien im Arbeitsordner (Berichte einheitlich in den Vault?).
- **4.6:** `api-checker` hat kein Bash und arbeitet laut eigenem Text ohne ETag.

---

## 4. Gemeinsame priorisierte Maßnahmenliste

> **Wichtig:** Jede Code-, Config-, Workflow- oder `.claude/`-/`.github/`-Änderung braucht vorab eine **separate Freigabe von Mathies**.

1. **Affix-Limit im Spiel prüfen (6 vs. 12)** – vor dem nächsten Merge klären und Doku/Code/Tests angleichen.
2. **Copy-Bug nach Filter-Load beheben (H3)** – nach Import/Share-Replace in den Advanced Mode wechseln. *(klein, hoch)*
3. **Regel-Check für Runen & Gems korrigieren (H1)** – Typ 17, 33 (und `rt`) in `covers()` ausnehmen. *(klein, hoch)*
4. **`.gitattributes` anlegen** – `* text=auto eol=lf` für zuverlässige Tests auf Windows. *(klein, hoch)*
5. **Hub-Freigaben & Fehlertext reparieren** – `deniedCommand()` in `server.js`, Vault-Lesen für Antigravity klären, `tools/i18n.mjs check` in `AGY_ALLOW`. *(klein, hoch)*
6. **Neon-Knopf reparieren** – Icon via `li()` statt festem `<i data-lucide>`, „Neon“ & Tooltip in allen `lang/*.json` ergänzen. *(klein, mittel)*
7. **Playwright lokal installieren & UI-Tests in CI aufnehmen** – zuerst meldend, später blockierend. *(klein/mittel, hoch)*
8. **Deploy (`pages.yml`) absichern** – beide Branches testen, `main` nicht durch `test` abbrechen, interne Dateien ausschließen (Allowlist oder `export-ignore`). *(mittel, hoch)*
9. **`tests/bz-measure.mjs` für Windows reparieren** – `fileURLToPath` nutzen. *(klein, mittel)*
10. **Screenshot-Prüfung (H2) & offene Modul-/Logik-Bugs** – fehlende Bedingungen in `drop-check.js`, sowie M3/M4/M5, `chase-p87`, `trash-leveling`, `documentElement.lang`, Tab in Schnellsuche. *(mittel, mittel)*
11. **`i18n check` erweitern & DE-Glossar korrigieren** – feste Texte in `index.html` prüfen; „Affix“, „Suffix“, „Highlight“ ins Glossar. *(mittel, mittel)*
12. **Kontext & Regeln aufräumen** – `ecc`, `pa-*` und ungenutzte MCP-Server projektbezogen abschalten; Regel-Widersprüche (`AGENTS.md`, `CLAUDE.md`, `FILE_OWNERSHIP.md`, `CONTRIBUTING.md`) und Agent-Anleitungen (`ui-i18n-auditor`, `api-checker`, `engine-measurer`) bereinigen; Reservierungen/T-001 klären. *(klein/mittel, mittel)*
13. **Mittelfristig (ohne Zeitdruck)** – Lucide verkleinern, `js/app.js` schrittweise auslagern (z. B. Share), CSP prüfen/eingrenzen, `git worktree` für parallele Läufe. *(mittel–groß)*
