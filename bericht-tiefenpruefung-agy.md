# Tiefenprüfung Oathfilter (Auftrag Antigravity, fertiggestellt von Claude)

Stand: 29.12.2026, Branch `test`, Commit `ed0e8af`. Nur geprüft, kein Code und keine Konfiguration geändert.

**Zur Unabhängigkeit:** Antigravity brach vor dem ersten Befund ab. Diesen Bericht hat deshalb Claude (Opus 5.6) geschrieben. `bericht-tiefenpruefung-claude.md` wurde nicht gelesen. Es ist trotzdem keine zweite Meinung eines anderen Modells.

**Kennzeichnung:** „geprüft“ = am Code, an Dateien oder durch Ausführen belegt. „Vermutung“ = abgeleitet. „Bekannt“ = steht schon in einem früheren Bericht, hier nur der heutige Stand. Aufwand: klein = eine Stelle, mittel = mehrere Dateien oder neue Tests, groß = Umbau.

**Während der Prüfung** änderte ein anderer Lauf `js/config.js`, `tests/run.mjs` und `tests/ui-smoke.mjs` (nicht committet). Diese Änderungen sind nicht bewertet, außer in 3.12.

## Testläufe

| Befehl | Ergebnis |
|---|---|
| `node tests/run.mjs` (Arbeitsordner, Windows) | 3877 bestanden, 2 fehlgeschlagen (Zeilenenden, siehe 3.2) |
| `node tests/run.mjs` (Kopie von `HEAD` mit LF) | 3879 bestanden, 0 fehlgeschlagen |
| `node tools/i18n.mjs check` | 0 Fehler, 737 Keys, 28 Sprachen, 730 Glossar-Hinweise |
| `node tests/bz-measure.mjs` | bricht auf Windows ab (siehe 3.3) |
| `node tests/ui-smoke.mjs` | **nicht geprüft**: Playwright fehlt (Exit 2) |

## 1. Skills

### Bestand
- **Claude, passend zum Projekt** (in dieser Sitzung gelistet): `oathfilter-aendern`, `oathfilter-merge`, `oathfilter-worker`, `oathfilter-dropsim`, `oathfilter-vault`, `oathfilter-logauswertung`, `bofilter-regeln`, `broken-oath-patch`, `broken-oath-api`. Inhalt der Skills nicht geprüft.
- **Antigravity:** 20 mitgelieferte Skills in `~/.gemini/antigravity-cli/builtin/skills` (z. B. `automation`, `memory`, `native_swarm`, `permissioned-github`). Kein Projekt-Skill: weder dort noch unter `.agents/`. Inhalt und tatsächliche Nutzung nicht geprüft.

### Befunde

**1.1 Antigravity hat keinen Projekt-Skill.**
- Beleg: Suche nach `SKILL.md` unter `~/.gemini`, nur mitgelieferte Treffer. Projektwissen kommt allein aus `AGENTS.md` und `.agents/rules/antigravity-rolle.md`.
- Vorschlag: Höchstens zwei kurze Skills mit echtem Ablauf: „UI-Text ändern“ (`todo`, `apply`, `check`) und „Engine ändern“ (Tests, Messung, Limits). Vorher prüfen, ob die CLI Projekt-Skills lädt.
- Aufwand: klein bis mittel. Sicherheit: Fehlen geprüft, Nutzen Vermutung.

**1.2 Die meisten Claude-Skills passen nicht zum Projekt.**
- Beleg: `ecc` 2.2.3 bringt 328 Skills, 99 Befehle und 72 Agents mit (`installed_plugins.json`, Ordner gezählt). Darunter Django, Kotlin, Cisco, HIPAA, Homelab, Perl. Das Projekt nutzt Vanilla-JS, Vue und Node.
- Folge: Die Skill-Liste dieser Sitzung war gekürzt („shortened to save room“). Beschreibungen endeten mitten im Wort, auch die der Projekt-Skills. Damit wird die richtige Auswahl schwerer.
- Vorschlag: siehe 2.1.
- Aufwand: klein. Sicherheit: geprüft.

**1.3 Mehrere Skills für dieselbe Aufgabe.**
- Beleg: Code-Review gibt es als `code-review`, `ecc:code-review`, `engineering:code-review`, `mattpocock-skills:code-review`, `caveman:caveman-review` und `superpowers:requesting-code-review`. TDD und Debugging ähnlich.
- Vorschlag: Je Aufgabe einen Skill festlegen.
- Aufwand: klein. Sicherheit: geprüft.

**Fehlend:** Ein Release-Check für „merge“ wäre sinnvoll. `oathfilter-merge` deckt ihn dem Namen nach ab; der Inhalt ist nicht geprüft.

## 2. Plugins, Erweiterungen, MCP

### Bestand
- **Claude, in `~/.claude/settings.json` aktiv:** `mattpocock-skills`, `ecc`, `andrej-karpathy-skills`, `ponytail`, `caveman`, `superpowers`. Alle auf Benutzerebene, gelten also für jedes Projekt.
- **Zusätzlich in der Sitzung sichtbar:** `playwright`, `obsidian`, `engineering`, `frontend-design`, `token-shield`, `pa-*` (Pixel Arcade) und Projekt-Plugins. Woher sie aktiviert werden, ist nicht geprüft.
- **MCP:** Google Calendar, Atlassian, Datadog, Linear, Notion und Slack sind nicht angemeldet. Cloudflare, Supabase, Claude Docs und `agent-hub` meldeten sich mit Anweisungen.
- **Antigravity:** `~/.gemini/config/mcp_config.json` enthält keine MCP-Server. Hub-Läufe sperren MCP zusätzlich (`tools/oathfilter-hub/server.js`, `deny: ['mcp(*)']`). Antigravitys Plugins sind nicht geprüft.

### Befunde

**2.1 `ecc` für dieses Projekt abschalten.**
- Beleg: Allein die Skill-Beschreibungen umfassen rund 98.500 Zeichen, grob 25.000 Tokens bei voller Länge. Die Liste wird gekürzt, die echten Kosten pro Sitzung liegen also darunter und sind nicht gemessen. Dazu kommen 72 Agent-Beschreibungen.
- Nutzen hier: gering. Brauchbar wären `vue-reviewer` und `a11y-architect`.
- Vorschlag: In der Projekteinstellung abschalten, nicht global löschen. Das ist eine Änderung an `.claude/`, also Mathies' Entscheidung.
- Aufwand: klein. Sicherheit: Umfang geprüft, Ersparnis Vermutung.

**2.2 Verhaltens-Plugins überlagern sich.**
- Beleg: Beim Start laden `caveman` (Stil), `ponytail` (Arbeitsweise) und `superpowers` (Skill-Pflicht vor jeder Antwort) ihre vollen Texte. `superpowers` verlangt Skills schon bei 1 % Wahrscheinlichkeit, `ponytail` verlangt das Minimum.
- Vorschlag: Eines für die Arbeitsweise behalten. Für Hub-Läufe reicht `ponytail` plus `AGENTS.md`.
- Aufwand: klein. Sicherheit: geprüft; Einfluss auf die Qualität Vermutung.

**2.3 Nicht angemeldete Dienste entfernen.**
- Beleg: Sechs MCP-Server melden bei jedem Start fehlende Anmeldung. Im Repo gibt es keinen Bezug zu ihnen.
- Vorschlag: `engineering` und den Kalender hier abschalten.
- Aufwand: klein. Sicherheit: geprüft.

**2.4 Playwright ist die einzige Erweiterung mit klarem Mehrwert, und sie fehlt lokal.**
- Beleg: `node tests/ui-smoke.mjs` endet mit Exit 2; im globalen npm-Ordner liegt kein `playwright`.
- Vorschlag: Playwright mit Chromium lokal installieren. Kostenlos. Das MCP-Plugin ersetzt den Testlauf nicht.
- Aufwand: klein. Sicherheit: geprüft.

**2.5 Kein weiteres Plugin nötig.** Für Übersetzungen reicht das vorhandene Abo mit `tools/i18n.mjs` (bekannt, `bericht-uebersetzung.md`). Preise wurden nicht neu geprüft.

## 3. Projektverbesserungen

### Deploy und Tests

**3.1 Ein Push auf `main` veröffentlicht `test` ungeprüft mit, und ein roter `test`-Push kann ein `main`-Deploy verhindern.**
- Beleg: `.github/workflows/pages.yml:19-24` testet nur den gepushten Stand. `:36-38` baut immer `origin/main` und `origin/test`. `:11-13` bricht einen laufenden Deploy der Gruppe `pages` ab.
- Folge 1: Ein fehlerhafter Stand auf `test` landet beim nächsten `main`-Push trotzdem unter `/test/`.
- Folge 2: Kommt kurz nach einem `main`-Push ein `test`-Push mit rotem Test, wird der `main`-Deploy abgebrochen und nicht nachgeholt.
- Vorschlag: Im Job `check` beide Stände testen; ein roter `test`-Stand darf `main` nicht aufhalten.
- Aufwand: mittel. Sicherheit: am Workflow geprüft, nicht auf GitHub nachgestellt. `.github/` ist für beide Agenten gesperrt.

**3.2 `.gitattributes` fehlt. Eine Datei löst zwei Probleme.**
- Zeilenenden (bekannt, weiter offen): `git ls-files --eol` zeigt `i/lf w/crlf`, `core.autocrlf=true`. Dadurch schlagen `tests/run.mjs:1104` und `:1165` auf Windows immer fehl. In der LF-Kopie bestehen alle Tests. Dauerhaft rote Tests verdecken echte Fehler.
- Interne Dateien auf der Webseite: `pages.yml:36-43` kopiert das ganze Repo und entfernt nur `.github`. `/test/bericht-logik.md` und `/CLAUDE.md` antworten mit HTTP 200. Das Repo ist öffentlich, es ist also kein Leck, aber unnötig.
- Vorschlag: `* text=auto eol=lf`, dazu `export-ignore` für `bericht-*.md`, `AGENTS.md`, `CLAUDE.md`, `.claude`, `tests`, `tools`. `git archive` beachtet das. **`CHANGELOG.md` nicht ausschließen**, die Seite lädt sie (`js/app.js:823`, `:849`).
- Aufwand: klein. Sicherheit: geprüft; Wirkung von `export-ignore` nicht getestet.

**3.3 `tests/bz-measure.mjs` läuft auf Windows nicht.**
- Beleg: `tests/bz-measure.mjs:13` nutzt `new URL(...).pathname`. Ergebnis: `ENOENT ... scandir 'C:\C:\Users\...'`.
- Folge: Schritt 3 des Agents `engine-measurer` und der Check aus `CONTRIBUTING.md:14` sind hier nicht ausführbar.
- Vorschlag: `fileURLToPath` verwenden.
- Aufwand: klein. Sicherheit: geprüft (ausgeführt).

**3.4 UI-Tests laufen nirgends automatisch.**
- Beleg: `pages.yml:23-24` führt nur Logik- und Übersetzungstest aus; lokal fehlt Playwright (2.4). Mehrere UI-Commits (`7670b4c`, `875fbd4`, `45d808e`) kamen seither hinzu. Ob sie anderswo getestet wurden, ist nicht geprüft.
- Vorschlag: Eigener CI-Job mit Playwright, zuerst nur meldend, später blockierend. Die Datei nutzt 232 Zeilen mit festen Wartezeiten (`waitForTimeout`); wackelige Läufe sind möglich.
- Aufwand: mittel. Sicherheit: geprüft; Wackeligkeit Vermutung.

### Logik (bekannt aus `bericht-logik.md`, heute erneut geprüft)

| Nr. | Stand | Beleg | Vorschlag | Aufwand | Sicherheit |
|---|---|---|---|---|---|
| 3.5 (H1) | **offen** | `js/modules.js`, `covers()`: „Any gear“ gegen Dwarven Runes, Gems und `rt` liefert jeweils `true` | Typ 17, 33 und `rt` ausnehmen, Test dazu | klein | geprüft (ausgeführt) |
| 3.6 (H2) | **offen** | `js/drop-check.js`, `dcRule()`: `nb`, `nr`, `na`, `d`, `k`, `an` kommen nicht vor | Bedingungen ergänzen, Unlesbares als „maybe“ | mittel | geprüft (Code) |
| 3.7 (H3) | **offen** | `js/app.js:1081` lädt den Filter ohne `ezMode("adv")`; `:643` kopiert im Easy Mode die Easy-Vorschau | Nach dem Laden in den Advanced Mode wechseln | klein | geprüft (Code), nicht im Browser |
| 3.8 (M3) | **offen** | 7 Affixe mit `n=2` wurden in 2 Regeln (6 und 1) geteilt | Bei `n>1` nicht teilen | klein | geprüft (ausgeführt, mit Limit 6) |
| 3.9 (M4) | **offen** | `js/app.js:682` liest `rs[0].id`; `shPreview` prüft 0 Regeln nicht | Bei 0 Regeln nur „Close“ anbieten | klein | geprüft (Code) |
| 3.10 (M5) | **offen** | `js/app.js:1502-1503`: unlesbarer Filter wird durch das Preset ersetzt | Alten Wert vorher sichern | klein | geprüft (Code) |

3.5 und 3.7 wiegen am schwersten: 3.5 rät zum Löschen funktionierender Regeln, bei 3.7 landet der falsche Filter im Spiel.

### UI, Übersetzung, Doku

**3.11 `i18n check` erkennt neue englische Texte nicht.**
- Beleg: `tools/i18n.mjs`, `check()` vergleicht nur mit `lang/de.json`. Fehlt ein Text überall, meldet er 0 Fehler. Genau das ist passiert: Der Tooltip „Switch between Classic Gold and Neon Accent theme“ (`index.html:64`) fehlt in allen Sprachen, ebenso „Neon“ und „Help: Sold samples“.
- Vorschlag: `check` zusätzlich die festen `title`, `aria-label` und `placeholder` aus `index.html` prüfen lassen, mit kurzer Ausnahmeliste.
- Aufwand: klein bis mittel. Sicherheit: geprüft.

**3.12 Das Limit für benannte Affixe ist widersprüchlich.**
- Beleg: `README.md:45` nennt 6, `AGENTS.md:22` nennt „6/12“. In `ed0e8af` steht `a:6`. Der parallele Lauf ändert `js/config.js` auf `a:12` („per Mathies“).
- Vorschlag: Im Spiel mit 7 Affixen bestätigen, dann `README.md` und die Vault-Notiz angleichen.
- Aufwand: klein. Sicherheit: Widerspruch geprüft, richtiger Wert **unbestätigt**.

**3.13 Deutsche Übersetzung enthält weiter grobe Fehler (bekannt).**
- Beleg: `lang/de.json`: „Any affix“ = „Beliebiges Suffix“, „Shadowed“ = „Regel mit Schatten“, „{n} Highlights“ = „{n} Höhepunkte“.
- Folge: „Suffix“ statt „Affix“ ist sachlich falsch, weil das Spiel beide Begriffe unterscheidet.
- Vorschlag: „Affix“, „Suffix“ und „Highlight“ ins Glossar aufnehmen, dann alle Sprachen darauf prüfen.
- Aufwand: mittel. Sicherheit: Deutsch geprüft, andere Sprachen nicht.

**3.14 Lucide ist sehr groß für wenige Symbole.**
- Beleg: `vendor/lucide-1.77.0.min.js` hat 499 KB. Im Code finden sich 18 fest genannte Symbolnamen; dynamische Namen können fehlen. `js/app.js:24-26` enthält bereits eigene SVGs als Ersatz.
- Vorschlag: Eine reduzierte Lucide-Datei nur mit den genutzten Symbolen in `vendor/`.
- Aufwand: mittel. Sicherheit: Größe geprüft, Ladezeitgewinn nicht gemessen.

**3.15 Tab-Taste in der Schnellsuche (bekannt, offen).** `js/quick-search.js:34` unterdrückt Tab, statt den Fokus im Dialog weiterzugeben. Aufwand: klein. Sicherheit: geprüft (Code).

**3.16 `js/app.js` ist mit 1619 Zeilen und 174 KB der Engpass.**
- Beleg: 64 Zeilen sind länger als 300 Zeichen. Rendering, Export, Share, Update-Prüfung und Backup liegen in einer Datei. Parallele Läufe kollidieren hier am ehesten.
- Vorschlag: Nur bei Gelegenheit auslagern, zuerst Share (ab `:858`). Kein großer Umbau.
- Aufwand: groß. Sicherheit: Umfang geprüft, Kollisionsrisiko Vermutung.

**Erledigt seit den früheren Berichten:** Regel-Leiste, Kontrast von `--text-dim`, `z-index` von `.qs-back`, Neon-Theme, Build-Label 130.

## 4. Workflows und Zusammenarbeit

**4.1 Der Hub nannte den falschen Abbruchgrund.**
- Gemeldet wurde: `node of.js start` nicht erlaubt. Tatsächlich passt dieser Befehl auf die Freigabeliste (Regex ausgeführt).
- Beleg: Antigravitys Protokoll `ae465d8d…` zeigt die echte Ablehnung: `read_file` auf `Oathfilter\Start.md` im Vault. Die parallel gestarteten Befehle wurden nur mit abgebrochen.
- Ursache der Falschmeldung: `deniedCommand()` in `tools/oathfilter-hub/server.js` sucht rückwärts den letzten Eintrag mit einer Kommandozeile, nicht die Ablehnung.
- Vorschlag: Zuerst nach „permission check failed“ suchen und diesen Text melden.
- Aufwand: klein. Sicherheit: geprüft.

**4.2 Antigravity soll den Vault lesen, darf es im Hub aber nicht.**
- Beleg: `AGENTS.md` verlangt `Start.md` als ersten Schritt, der Hub-Auftrag erlaubt Vault-Pflege. `AGY_ALLOW` enthält jedoch keine Freigabe für den Vault-Ordner.
- Folge: Jeder Lauf, der die Regel befolgt, kann sofort abbrechen.
- Vorschlag: Lesen für den Vault freigeben, Schreiben nur im Prüfschritt. Oder die Leseregel für Hub-Läufe streichen.
- Aufwand: klein. Sicherheit: Ablehnung geprüft; Häufigkeit Vermutung. Mathies muss entscheiden.

**4.3 `tools/i18n.mjs check` fehlt in Antigravitys Freigabeliste.**
- Beleg: Regex-Test ergibt „nicht erlaubt“, obwohl `CONTRIBUTING.md:16` den Check vor jedem Push verlangt.
- Folge: Antigravity kann UI-Texte ändern, aber nicht prüfen. Das passt zu 3.11.
- Vorschlag: `check` und `todo` freigeben.
- Aufwand: klein. Sicherheit: geprüft.

**4.4 Regeln widersprechen sich.**

| Thema | Stelle A | Stelle B |
|---|---|---|
| Vault-Pflege | `FILE_OWNERSHIP.md`: „Nur Claude“ | gleiche Datei und `antigravity-rolle.md`: Antigravity darf |
| OK vor Änderung | `CLAUDE.md`: immer warten | `AGENTS.md`: im Hub vorab genehmigt |
| Mobil | `AGENTS.md:25`: keine Anpassungen | Commit `48e8176` vergrößert Touch-Ziele; der UI-Test hat einen 420px-Lauf |
| CI | `CONTRIBUTING.md:18`: Checks laufen nicht in CI | `pages.yml:23-24`: zwei Checks laufen |
| UI-Test | `ui-i18n-auditor.md`: Vue und Lucide vom CDN | `CONTRIBUTING.md:22`: alles lokal in `vendor/` |

- Vorschlag: `AGENTS.md` als einzige Regelquelle, `CLAUDE.md` importiert sie und behält nur Claude-Eigenes. Bisher verweist `CLAUDE.md` nicht auf `AGENTS.md`.
- Aufwand: klein. Sicherheit: geprüft.

**4.5 Reservierungen veralten und schützen nicht.**
- Beleg: `CURRENT_WORK.md` führt für T-001 `index.html`, `css/theme.css`, `js/app.js` bei Antigravity seit 28.12. `TASK_BOARD.md` führt T-001 als READY bei Claude Code. Der parallele Lauf an `js/config.js` hat keine Reservierung.
- Vorschlag: Der Hub setzt und löscht Reservierungen selbst beim Start und Ende eines Laufs.
- Aufwand: mittel. Sicherheit: geprüft.

**4.6 Alle Läufe teilen sich einen Arbeitsordner.**
- Beleg: Während dieser Prüfung änderten sich drei Dateien durch einen anderen Lauf. Testergebnisse können dadurch einen fremden Zwischenstand messen.
- Vorschlag: Schreibende Läufe in eigenen `git worktree`-Ordnern.
- Aufwand: mittel. Sicherheit: geprüft; Aufwand im Hub geschätzt.

**4.7 Viele Nachbesserungen.**
- Beleg: `statistik.jsonl`, 66 Läufe seit 26.12.: Claude-Code-Läufe 8 von 17 nachgebessert, Antigravity 6 von 15. Tokens: Claude-Code rund 50,6 Mio., Antigravity-Code rund 2,5 Mio. Die Zählweisen sind vermutlich verschieden (Cache), also nicht direkt vergleichbar.
- Vorschlag: Vor der Übergabe feste Prüfungen laufen lassen (Tests, `i18n check`). Dafür müssen 3.2, 3.3 und 4.3 zuerst gelöst sein.
- Aufwand: klein. Sicherheit: Zahlen geprüft, Ursache Vermutung.

**4.8 Claude-Subagents:** Aufteilung und Leserechte sind sinnvoll. Zwei Korrekturen: `engine-measurer` scheitert unter Windows an 3.3, `ui-i18n-auditor` beschreibt den CDN-Weg von früher. Aufwand: klein. Sicherheit: geprüft; die Agents selbst wurden nicht gestartet.

## 5. Die 10 wichtigsten Maßnahmen

| Rang | Maßnahme | Befund | Nutzen | Aufwand |
|---|---|---|---|---|
| 1 | Nach dem Laden eines geteilten Filters in den Advanced Mode wechseln | 3.7 | hoch: sonst falscher Filter im Spiel | klein |
| 2 | Regel-Check: Runen und Gems nicht mehr als verdeckt melden | 3.5 | hoch: verhindert gelöschte Regeln | klein |
| 3 | `.gitattributes` anlegen (Zeilenenden, interne Dateien) | 3.2 | hoch: Tests werden auf Windows aussagekräftig | klein |
| 4 | Hub: Vault-Lesen klären, echten Ablehnungsgrund melden, `i18n check` freigeben | 4.1–4.3 | hoch: weniger abgebrochene Läufe | klein |
| 5 | Playwright installieren, danach UI-Tests in CI | 2.4, 3.4 | hoch: UI ist derzeit ungeprüft | klein, dann mittel |
| 6 | Deploy: beide Branches testen, `main` nicht durch `test` blockieren | 3.1 | hoch, aber seltener Fall | mittel |
| 7 | Screenshot-Prüfung um fehlende Bedingungen ergänzen | 3.6 | mittel bis hoch: falsche Auskunft | mittel |
| 8 | `bz-measure.mjs` für Windows reparieren | 3.3 | mittel | klein |
| 9 | `i18n check` um Texte aus `index.html` erweitern, „Affix“ ins Glossar | 3.11, 3.13 | mittel | mittel |
| 10 | Regeln zusammenführen, `ecc` hier abschalten | 4.4, 2.1 | mittel: weniger Widersprüche und Kontext | klein |

### Entscheidungen für Mathies
1. Darf Antigravity im Hub den Vault lesen (4.2)?
2. Gelten 6 oder 12 benannte Affixe pro Regel, und ist das im Spiel bestätigt (3.12)?
3. Freigabe für Änderungen an gesperrten Stellen: `.github/`, `.claude/`, `tools/oathfilter-hub/` (Maßnahmen 4, 5, 6, 10).

## Nicht geprüft
- UI im Browser, einschließlich 3.7, 3.9 und 3.15 als Klickfolge.
- Verhalten im Spiel; alle Aussagen folgen der Logik der Seite.
- Vault, Cloudflare-Worker, Datenbank, Rechtsseiten, Secrets.
- Inhalte der Claude- und Antigravity-Skills, Antigravitys Plugins, Herkunft der nicht in `settings.json` aktivierten Claude-Plugins.
- `js/app.js`, `tests/run.mjs` und `tests/ui-smoke.mjs` nur in Auszügen gelesen, `index.html` bis Zeile 130.
