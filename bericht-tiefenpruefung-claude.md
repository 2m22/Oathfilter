# Tiefenprüfung Oathfilter (Claude)

Stand 2026-12-29, Branch `test`, Commit 029a092. Nur geprüft: kein Code, keine Einstellung und kein Plugin geändert.
`bericht-tiefenpruefung-agy.md` wurde nicht gelesen.

**Sicherheit:** „geprüft“ = gemessen, ausgeführt oder direkt in der Datei gelesen. „Vermutung“ = Schluss daraus, nicht nachgestellt.
**Aufwand:** klein = bis etwa 20 geänderte Zeilen oder eine Einstellung, mittel = mehrere Dateien mit Tests, groß = Umbau.
**Bekannt** = steht schon in einem anderen `bericht-*.md`.

## Testläufe

| Lauf | Ergebnis |
|---|---|
| `node tests/run.mjs` im Arbeitsordner | 3880 bestanden, 2 fehlgeschlagen (nur Zeilenenden, siehe 3.5) |
| `node tests/run.mjs` in einer LF-Kopie von `HEAD` | 3882 bestanden, 0 fehlgeschlagen |
| `node tools/i18n.mjs check` | 737 Schlüssel, 28 Sprachen, 0 Fehler, 730 Glossar-Hinweise |
| `node tests/ui-smoke.mjs`, normaler Aufruf | nicht gelaufen: Exit 2, Playwright fehlt |
| `node tests/ui-smoke.mjs` mit Playwright aus dem npx-Cache und vorhandenem Browser 1260 | 835 bestanden, 13 fehlgeschlagen, alle 13 im Durchlauf ohne Lucide (siehe 3.3) |

Der letzte Lauf nutzte eine Browser-Version, die nicht zur Playwright-Version passt (erwartet 1259). Er lief trotzdem durch.

## 1. Skills

### 1.1 Welche helfen
| Skills | Nutzen hier |
|---|---|
| `oathfilter-aendern`, `oathfilter-merge`, `oathfilter-vault`, `oathfilter-worker`, `oathfilter-dropsim`, `oathfilter-logauswertung`, `bofilter-regeln`, `broken-oath-patch`, `broken-oath-api` | Am wertvollsten, weil sie laut Namen und Kurztext genau dieses Projekt abdecken. |
| `superpowers:systematic-debugging`, `superpowers:verification-before-completion` | Passen zu Fehlersuche und Testpflicht. |
| `ponytail`, `ponytail-review` | Halten Änderungen klein. |
| eingebautes `code-review` | Reicht für die Prüfung von Diffs. |

- **Beleg:** Skill-Liste dieser Sitzung. Die Inhalte der Projekt-Skills wurden nicht gelesen.
- **Vorschlag:** Diese behalten.
- **Aufwand:** keiner. **Sicherheit:** Vorhandensein geprüft, Nutzen ist eine Einschätzung.

### 1.2 ECC kostet am meisten und passt am wenigsten
- **Beleg:** ECC 2.2.3 bringt 328 Skills, 99 Befehle und 72 Agents mit. Allein die Beschreibungen der Skills haben rund 101.000 Zeichen, die der Agents rund 15.000. Die Skill-Beschreibungen sind in der Sitzung schon gekürzt („This list is shortened“), Namen und Agent-Texte stehen trotzdem im Kontext. Die meisten Themen kommen hier nicht vor (Django, Kotlin, Zollrecht, Netzwerktechnik, Healthcare).
- **Folge:** Durch die Kürzung sind auch die Beschreibungen der Projekt-Skills abgeschnitten, zum Beispiel „oathfilter-aendern: Bei jedem…“. Das erschwert die richtige Auswahl.
- **Vorschlag:** ECC für dieses Projekt abschalten. Brauchbare Einzelteile wie `vue-patterns` bei Bedarf einzeln übernehmen.
- **Aufwand:** klein. **Sicherheit:** Zahlen geprüft, bessere Auswahl danach ist eine Vermutung.

### 1.3 Überschneidungen
| Zweck | Mehrfach vorhanden | Empfehlung |
|---|---|---|
| Code-Review | eingebaut, `ecc`, `mattpocock-skills`, `engineering`, `caveman`, `ponytail`, `superpowers` | eingebautes `code-review` |
| Tests zuerst | `superpowers`, `ecc`, `mattpocock-skills` | `superpowers` |
| Fehlersuche | `superpowers`, `mattpocock-skills`, `engineering`, `caveman:investigate-first` | `superpowers` |
| Kleine Änderungen | `ponytail`, `karpathy-guidelines`, `caveman:surgical-patch`, `caveman:lean-build` | `ponytail` |
| Tokens sparen | `caveman`, `token-shield`, `pa-sparsam`, mehrere ECC-Skills | `caveman` |

- **Beleg:** Skill-Liste dieser Sitzung.
- **Vorschlag:** `mattpocock-skills` und `andrej-karpathy-skills` abschalten, wenn sie nicht bewusst genutzt werden. Beide sind klein, der Gewinn ist eher Klarheit als Kontext.
- **Aufwand:** klein. **Sicherheit:** Doppelung nach Name und Kurztext geprüft, Inhalte nicht verglichen.

### 1.4 Skills aus einem anderen Projekt
- **Beleg:** `pa-spielcode-aendern`, `pa-modul-release`, `pa-pixel-monsters`, `pa-log-pflegen`, `pa-tests-und-fps`, `pa-sparsam`. Mindestens `pa-tests-und-fps` gehört laut Kurztext zu Pixel Arcade.
- **Vorschlag:** Nur im anderen Projekt aktivieren. Vorsicht bei `pa-sparsam`: „Bei jeder…“ deutet auf eine allgemeine Regel hin, vorher ansehen.
- **Aufwand:** klein. **Sicherheit:** Vorhandensein geprüft, Zuordnung der übrigen ist eine Vermutung.

### 1.5 Was fehlt
- Eine feste, funktionierende Anleitung für den UI-Test unter Windows (siehe 3.2). Der Abschnitt dazu im Agent `ui-i18n-auditor` ist veraltet (siehe 4.6).
- **Vorschlag:** Den richtigen Aufruf in `oathfilter-aendern` oder `AGENTS.md` ergänzen, keinen neuen Skill anlegen.
- **Aufwand:** klein. **Sicherheit:** geprüft, dass der normale Aufruf scheitert.

## 2. Plugins/Erweiterungen/MCP

### 2.1 Aktive Plugins
Global eingeschaltet sind sechs: `mattpocock-skills`, `ecc`, `andrej-karpathy-skills`, `ponytail`, `caveman`, `superpowers`.
Im Repo gibt es keine `.claude/settings.json`, also keine Auswahl pro Projekt. Weitere Skills wie `obsidian`, `engineering`, `token-shield`, `frontend-design` und die Projekt-Skills stehen nicht in dieser Liste. Sie kommen vermutlich über das synchronisierte Claude-Konto.

- **Vorschlag:** Plugins pro Projekt auswählen: `superpowers`, `caveman`, `ponytail` und die Projekt-Skills an, der Rest aus.
- **Aufwand:** klein. **Sicherheit:** Liste geprüft, Herkunft der übrigen ist eine Vermutung.

### 2.2 ECC-Hooks laufen bei fast jeder Aktion
- **Beleg:** `hooks/hooks.json` von ECC enthält 28 Hook-Gruppen, davon 10 vor Werkzeugaufrufen und 8 beim Stoppen. Mehrere gelten für alle Werkzeuge (`.*`).
- **Folge:** Zusätzliche Arbeit bei jedem Schritt. Außerdem blendet ECC beim Start eine Zusammenfassung der letzten Sitzung ein. In dieser Sitzung nannte sie Auftrag und Datei der Antigravity-Prüfung. Für eine unabhängige Zweitprüfung ist das ungünstig.
- **Vorschlag:** Mit ECC abschalten. Bleibt ECC an, wenigstens die Sitzungs-Zusammenfassung abschalten.
- **Aufwand:** klein. **Sicherheit:** Anzahl und Einblendung geprüft, Zeitverlust nicht gemessen.

### 2.3 Drei Start-Hooks mit teils widersprüchlichen Regeln
- **Beleg:** Die Skill-Texte hinter `caveman`, `ponytail` und `superpowers` haben zusammen etwa 11.400 Bytes und werden bei jedem Start geladen.
- **Widerspruch:** `superpowers` verlangt einen Skill-Aufruf schon bei „1% chance“. `caveman` und `ponytail` wollen möglichst wenig Aufwand. Bei knappem Kontingent arbeitet `superpowers` dagegen.
- **Vorschlag:** In `AGENTS.md` einen Satz ergänzen: Skills nur laden, wenn sie klar zur Aufgabe passen. Projektregeln haben laut `superpowers` Vorrang.
- **Aufwand:** klein. **Sicherheit:** geprüft.

### 2.4 Plugin-Agents gegen die Haiku-Regel
- **Beleg:** `CLAUDE.md` erlaubt Subagents nur mit Haiku, Ausnahme `issue-triage`. ECC bietet 72 Agents an, einige mit „MUST BE USED“, zum Beispiel `ecc:code-reviewer` („for all code changes“), `ecc:typescript-reviewer` und `ecc:vue-reviewer`.
- **Vorschlag:** Entfällt mit dem Abschalten von ECC. Sonst in `CLAUDE.md` festhalten: nur Agents aus `.claude/agents/`.
- **Aufwand:** klein. **Sicherheit:** Texte geprüft; welche Modelle die ECC-Agents nutzen, nicht geprüft.

### 2.5 MCP-Server
| Server | Befund | Vorschlag |
|---|---|---|
| `engineering` (Atlassian, Datadog, Linear, Notion, Slack) | nicht angemeldet, im Projekt kein Bezug gefunden | abschalten |
| Google Calendar | nicht angemeldet | abschalten, falls ungenutzt |
| Supabase | verbunden; das Projekt nutzt Cloudflare D1 | für dieses Projekt abschalten |
| Cloudflare Developer Platform | meldet sich selbst als „DEPRECATED“ | ersetzen oder entfernen |
| `chrome-devtools` (ECC) und `playwright` | gleicher Zweck | nur `playwright` behalten |
| `agent-hub` | Konkurrenz zu `.agents/` und `of.js`: eigene Reservierungen, eigene Nachrichten | für einen Weg entscheiden, sonst entstehen zwei Stände |

- **Beleg:** Serverliste und Servertexte dieser Sitzung, globale MCP-Liste (nur Namen).
- **Aufwand:** klein. **Sicherheit:** Status geprüft; ob Mathies sie anderswo nutzt, ist offen.

## 3. Projektverbesserungen (Code, UI, i18n, Tests, Deploy)

### 3.1 „Copy“ kopiert nach dem Laden den falschen Filter (hoch)
**Bekannt** als H3 in `bericht-logik.md`, dort nur am Code belegt. Jetzt im Browser nachgestellt.
- **Beleg:** Erstbesuch, Filter mit 1 Regel im Import-Tab geladen, in den Editor gewechselt, „Copy filter code“ geklickt. Kopiert wurden 22 Regeln statt 1. Ursache: `js/app.js:541` (`setFilter`) lässt den Easy Mode an, `js/app.js:643` kopiert dann die Easy-Vorschau.
- **Vermutlich ebenso:** Share-Link mit „Replace my filter“ (`js/app.js:1081`), weil dort derselbe Ablauf ohne Moduswechsel steht. Diesen Weg habe ich nicht geklickt.
- **Vorschlag:** Beim Laden eines fremden Filters in den Advanced Mode wechseln, dazu ein UI-Test.
- **Aufwand:** klein. **Sicherheit:** Import geprüft, Share-Link Vermutung.

### 3.2 Der UI-Test läuft nirgends automatisch
- **Beleg:** `.github/workflows/pages.yml:23-24` startet nur `tests/run.mjs` und `tools/i18n.mjs check`. Lokal endet der normale Aufruf mit „SKIPPED: Playwright is not installed“.
- **Folge:** Fehler wie 3.3 bleiben unbemerkt. Commit c96dbf1 hat den UI-Test sogar geändert; ob er danach lief, ist nicht belegt.
- **Vorschlag:** Eigener CI-Job mit fest eingestellter Playwright-Version. Zuerst nur meldend, nach stabilen Läufen blockierend. `.github/` ist für Agents gesperrt, Mathies muss das freigeben.
- **Aufwand:** mittel. **Sicherheit:** geprüft.

### 3.3 Neon-Knopf: Icon fehlt ohne Lucide, Texte sind nicht übersetzt
- **Beleg Icon:** `index.html:64` enthält ein festes `<i data-lucide="sparkles">`. Lädt Lucide nicht, bleibt der Platzhalter leer. Das erklärt alle 13 Fehler im UI-Test. Eingeführt mit 875fbd4.
- **Beleg Texte:** „Neon“ und der Tooltip „Switch between Classic Gold and Neon Accent theme“ fehlen in `ui3` von `de`, `fr` und `ja` (Stichprobe). `AGENTS.md` verlangt Einträge in allen Sprachen.
- **Warum es niemand merkte:** `tools/i18n.mjs check` vergleicht die Sprachdateien miteinander. Ein Text, der überall fehlt, fällt nicht auf.
- **Vorschlag:** Icon über die vorhandene Funktion `li()` setzen (`js/app.js:26`), Texte ergänzen. Dazu eine Prüfung für sichtbare Texte ohne Schlüssel.
- **Aufwand:** klein, die neue Prüfung mittel. **Sicherheit:** geprüft.

### 3.4 Affix-Limit 12 ist nicht belegt (hoch, falls falsch)
- **Beleg:** `js/config.js:10` hat jetzt `a:12`, mit dem Vermerk „per Mathies, Patch 87 was 6“ (Commit c96dbf1). `CHANGELOG.md:354` nennt „6 named lines … as in the game“. Eine gezielte Suche im Vault fand keinen Beleg für 12.
- **Folge:** Easy Mode, Build-Import und Module packen bis zu 12 Affixe in eine Regel. Erlaubt das Spiel nur 6, können exportierte Regeln falsch wirken. Die Seite warnt dann erst ab 13.
- **Veraltet dadurch:** `AGENTS.md` („6/12“), Kommentare in `js/easy-gen.js:124`, `js/easy-gen.js:134` und `js/app.js:332`, Testtext in `tests/run.mjs:434`.
- **Vorschlag:** Vor dem nächsten Merge im Spiel testen: eine Regel mit 7 Affixen einfügen und wieder exportieren. Quelle und Datum in `js/config.js` eintragen.
- **Aufwand:** klein. **Sicherheit:** Widerspruch geprüft, Verhalten im Spiel ungeprüft.

### 3.5 Zwei Tests scheitern auf Windows immer
**Bekannt** aus `bericht-datenpruefung.md` und `bericht-api-abgleich.md`.
- **Beleg:** `core.autocrlf=true`, keine `.gitattributes`. `data/*.json` liegen im Index mit LF, im Arbeitsordner mit CRLF. In der LF-Kopie bestehen alle Tests.
- **Folge:** Zwei dauerhaft rote Tests verdecken echte Fehler. `node of.js check` meldet deshalb immer einen Fehler.
- **Vorschlag:** `.gitattributes` mit `* text=auto eol=lf` und Ausnahmen für Bilder.
- **Aufwand:** klein. Nur einspielen, wenn kein anderer Agent arbeitet. **Sicherheit:** Ursache geprüft, Lösung nicht ausprobiert.

### 3.6 Regel-Check meldet Runen- und Gem-Regeln als verdeckt
**Bekannt** als H1 in `bericht-logik.md`, weiterhin offen.
- **Beleg:** Erneut nachgestellt: `covers()` liefert für „Any gear“ gegen Typ 33 (Runen) und Typ 17 (Gems) „wahr“. Ursache in `js/modules.js`, Funktion `covers`: ausgenommen ist nur Typ 14.
- **Folge:** Nutzer könnten funktionierende Regeln entfernen.
- **Vorschlag:** Wie in H1 beschrieben, mit Test.
- **Aufwand:** klein. **Sicherheit:** geprüft.

### 3.7 Weitere bekannte Punkte
| Punkt | Quelle | Heute |
|---|---|---|
| Screenshot-Prüfung ignoriert mehrere Bedingungen | H2 in `bericht-logik.md` | `js/drop-check.js` seitdem nicht geändert, nicht erneut nachgestellt |
| Modul `chase-p87` trifft nie | `bericht-module.md` | Modul noch vorhanden, `js/modules.js:276` |
| Text von `trash-leveling` sagt das Gegenteil | `bericht-module.md` | Text unverändert, `js/modules.js:311` |
| Empfohlene Position `pos` ohne Wirkung | `bericht-module.md` | in `js/module-ui.js` weiter nicht verwendet |

- **Aufwand:** Texte klein, H2 mittel. **Sicherheit:** wie in der Spalte „Heute“.

### 3.8 Seitensprache bleibt für Screenreader Englisch
- **Beleg:** Nach dem Umschalten auf Deutsch steht `document.documentElement.lang` weiter auf `en` (im Browser geprüft). In `js/` gibt es keine Stelle, die es setzt.
- **Folge:** Screenreader lesen übersetzte Texte mit englischer Aussprache, der Browser bietet eventuell eine Übersetzung an.
- **Vorschlag:** In `setLang` das Attribut setzen. Englisch bleibende Guide-Texte mit `lang="en"` markieren.
- **Aufwand:** klein. **Sicherheit:** geprüft.

### 3.9 Deploy veröffentlicht interne Dateien
- **Beleg:** `.github/workflows/pages.yml:36` und `:38` packen den ganzen Branch in die Seite, `:43` entfernt nur `.github`. Damit liegen `AGENTS.md`, `CLAUDE.md`, `.claude/`, `tests/`, `tools/` und die eingecheckten `bericht-*.md` unter `/test/`, nach einem Merge auch auf der Hauptseite.
- **Einordnung:** Das Repo ist ohnehin öffentlich, also kein Geheimnis-Leck. Es ist unnötiger Ballast.
- **Vorschlag:** Nur `index.html`, `css`, `js`, `data`, `lang`, `vendor`, Icons, `robots.txt`, `LICENSE` und `CHANGELOG.md` ausliefern. Vorher prüfen, welche Dateien die Seite sonst noch lädt.
- **Aufwand:** klein. **Sicherheit:** Ablauf geprüft, Live-Adressen nicht aufgerufen.

### 3.10 Deploy prüft nur einen Branch, veröffentlicht aber beide
- **Beleg:** Der Job `check` testet den gepushten Stand, `build` veröffentlicht `origin/main` und `origin/test` (`pages.yml:15-38`).
- **Folge:** Ein Stand auf `test`, dessen Tests scheitern, geht beim nächsten Push auf `main` trotzdem unter `/test/` online.
- **Vorschlag:** Beide Branches prüfen oder den Fehler bewusst hinnehmen, weil nur die Testseite betroffen ist.
- **Aufwand:** klein. **Sicherheit:** aus dem Ablauf gelesen, nicht nachgestellt.

### 3.11 Ladegröße
- **Beleg (komprimiert):** Lucide 118 KB, Schriften 92 KB, Tailwind-Browserversion 76 KB, Vue 65 KB, `js/app.js` 60 KB. Eine grobe Suche fand nur 18 verschiedene fest geschriebene Icon-Aufrufe, geladen wird aber die ganze Lucide-Bibliothek. Tailwind blockiert den Seitenaufbau (`index.html:19`, ohne `defer`).
- **Vorschlag:** Lucide auf die genutzten Icons verkleinern. `js/app.js:25` hat schon eingebaute Ersatz-Icons, das ist ein guter Ausgangspunkt. Tailwind fertig erzeugt ausliefern wäre möglich, widerspricht aber dem Grundsatz „kein Build-Schritt“.
- **Aufwand:** Lucide mittel, Tailwind groß. **Sicherheit:** Größen geprüft, gefühlter Gewinn nicht gemessen.

### 3.12 `js/app.js` ist zu groß
- **Beleg:** 174 KB, 1619 Zeilen, 64 davon über 300 Zeichen, die längste 4337 Zeichen. 33 Zeilen mit `innerHTML`, 31 leere `catch`-Blöcke.
- **Folge:** Zwei Agents kommen sich hier schnell in die Quere, und jedes Lesen kostet viele Tokens.
- **Vorschlag:** Kein großer Umbau. Bei der nächsten Änderung den betroffenen Teil auslagern, zuerst Share-Links (ab Zeile 858) oder Item-Prüfung (ab Zeile 1143). Leere `catch`-Blöcke nur dort behandeln, wo Daten verloren gehen können.
- **Aufwand:** groß, in Schritten mittel. **Sicherheit:** Zahlen geprüft.

### 3.13 Content-Security-Policy ist weit offen
- **Beleg:** `index.html:7` erlaubt `'unsafe-inline'`, `'unsafe-eval'` und ganz `cdn.jsdelivr.net` für Skripte. Die Bibliotheken liegen inzwischen in `vendor/`. In `js/` steht kein direkter Verweis auf jsdelivr.
- **Vermutung:** Tesseract lädt Worker und Sprachdaten von dort, und Vue braucht `unsafe-eval` für Vorlagen im Browser.
- **Vorschlag:** Erst den Screenshot-Check im Netzwerk-Protokoll beobachten, dann die Freigabe auf die nötigen Pfade eingrenzen. Fremde Texte werden an den geprüften Stellen mit `esc()` abgesichert.
- **Aufwand:** mittel. **Sicherheit:** Regel geprüft, Grund Vermutung, `esc()` nur stichprobenartig.

### 3.14 Tests hängen am Quelltext
- **Beleg:** `tests/run.mjs` hat 1658 Zeilen in einer Datei. Einige Prüfungen suchen Text im Code statt Verhalten zu testen, zum Beispiel `tests/run.mjs:434`.
- **Folge:** Umbauten machen Tests rot, obwohl nichts kaputt ist.
- **Vorschlag:** Nicht umschreiben. Neue Tests nach Verhalten schreiben und in Themen-Dateien ablegen.
- **Aufwand:** laufend klein. **Sicherheit:** geprüft, Umfang nicht gezählt.

## 4. Workflows und Zusammenarbeit Claude und Antigravity

### 4.1 Widersprüche in den Regeln
| Thema | Stelle A | Stelle B | Vorschlag |
|---|---|---|---|
| Vault-Pflege | `FILE_OWNERSHIP.md:6`: nur Claude | `FILE_OWNERSHIP.md:9` und `antigravity-rolle.md:10`: Antigravity darf | Zeile 6 anpassen |
| OK vor Änderungen | `CLAUDE.md`: immer Plan nennen und warten | `AGENTS.md`: im Hub vorab genehmigt | Ausnahme in `CLAUDE.md` nennen |
| Push | `AGENTS.md`, Workflow Schritt 6: auf `test` pushen | `FILE_OWNERSHIP.md:6` und `antigravity-rolle.md:8`: Antigravity nie | in `AGENTS.md` ergänzen |
| Affix-Limit | `AGENTS.md`: „6/12“ | `js/config.js:10`: 12 | nach dem Spieltest angleichen |
| Mobil | `AGENTS.md`: keine mobilen Tests oder Anpassungen | `tests/ui-smoke.mjs` prüft 420 px, 48e8176 vergrößert Touch-Flächen | klären, was gilt |

- **Aufwand:** klein. **Sicherheit:** geprüft.

### 4.2 Reservierungen sind nur ein Hinweis
- **Beleg:** `of.js:83-95` (`agy-commit`) prüft nicht, ob eine Datei reserviert ist. Direktes `git commit` prüft es ebenfalls nicht. In `of.js:46` zählt eine Reservierung mit derselben Aufgaben-Nummer nicht als Konflikt, auch wenn sie vom anderen Agenten stammt.
- **Vorschlag:** `agy-commit` soll abbrechen, wenn der andere Agent die Datei reserviert hat. Den Konflikt nach Aufgabe **und** Agent prüfen. `of.js` ist gesperrt, das braucht eine Freigabe.
- **Aufwand:** klein. **Sicherheit:** am Code geprüft, nicht ausgelöst.

### 4.3 Aufgabenlisten werden nicht gepflegt
- **Beleg:** `CURRENT_WORK.md:8` reserviert `index.html`, `css/theme.css` und `js/app.js` seit 2026-12-28 für Antigravity unter T-001. Auf dem Board ist T-001 aber „Hub einrichten und testen“, zugewiesen an Claude, Status READY (`TASK_BOARD.md:19-26`). Übergaben und Blocker sind leer, obwohl es viele `agy:`-Commits gibt.
- **Folge:** Die wichtigsten Dateien wirken dauerhaft belegt.
- **Vorschlag:** Der Hub soll Reservierung und Freigabe selbst setzen. Bis dahin Reservierungen nach 24 Stunden als abgelaufen anzeigen. T-001 von Mathies oder Antigravity klären lassen.
- **Aufwand:** klein bis mittel. **Sicherheit:** Dateien geprüft; ob die Reservierung noch gebraucht wird, ist offen.

### 4.4 Vorgemerkte Änderung in `js/app.js` nicht gefunden
- **Beleg:** Der Auftrag nennt eine vorgemerkte, nicht committete Änderung. `git status` und `git diff --cached` zeigten zu Beginn keine. Der letzte Commit an der Datei ist 45d808e (Regel-Balken).
- **Vermutung:** Die Änderung wurde mit 45d808e committet. Ich habe die Datei nicht angefasst.
- **Vorschlag:** Prüfschritt soll kurz bestätigen, dass nichts verloren ging.
- **Aufwand:** klein. **Sicherheit:** Git-Stand geprüft, Ursache Vermutung.

### 4.5 Sperrliste hat Lücken
- **Beleg:** `of.js:10` sperrt `tools/oathfilter-hub`, `.claude`, `.agents/rules`, `.github`, `LICENSE` und `of.js`. `CLAUDE.md` und `AGENTS.md` fehlen. Rechtliche Texte sind nur per Regel geschützt, nicht technisch. Im Repo gibt es keine Claude-Einstellung, die einen Push auf `main` blockiert.
- **Vorschlag:** `CLAUDE.md` und `AGENTS.md` aufnehmen. In `.claude/settings.json` eine Sperre für Pushes auf `main` setzen, sofern „merge“ dann bewusst von Mathies ausgeführt wird. Zusätzlich Branch-Schutz auf GitHub.
- **Aufwand:** klein. **Sicherheit:** Liste geprüft; Sperren im Hub-Server und auf GitHub nicht vollständig geprüft.

### 4.6 Die sechs Agents
| Agent | Befund | Vorschlag |
|---|---|---|
| `ui-i18n-auditor` | Schritt 4 beschreibt Vue und Lucide vom CDN, beide liegen in `vendor/`. `npm root -g` zeigt hier auf einen Ordner, den es nicht gibt. | Anleitung erneuern, Neon-Fall (3.3) als Beispiel |
| `api-checker` | Hat kein Bash und kann `tools/api-check.mjs` nicht starten. Muss laut eigenem Text ohne ETag arbeiten, obwohl `CLAUDE.md` ETag verlangt. | Bash geben und das Skript nutzen |
| `engine-measurer` | Guter Ablauf. Die Stichprobe n = 2..20 stammt aus der Zeit mit Limit 6. | nach dem Spieltest (3.4) größere n prüfen |
| `gamefiles-reader` | Klar begrenzt, keine Lücke gefunden. | behalten |
| `issue-triage` | Einziger Agent mit Schreibrechten nach außen und mit Opus. Issue-Texte werden richtig als Daten behandelt. „Nur lesen“ ist bei Bash nur eine Anweisung, keine Sperre. | behalten, nur auf Anfrage |
| `Explore` | Kurz und passend. | behalten |

- **Beleg:** `.claude/agents/*.md`, vor allem `ui-i18n-auditor.md:17`, `api-checker.md:4` und `:17`, `engine-measurer.md:17`.
- **Aufwand:** klein. **Sicherheit:** geprüft; `tools/api-check.mjs` nicht ausgeführt.

### 4.7 Wer hat was gemacht
- **Beleg:** Von 26 Commits zwischen `origin/main` und `test` stehen 25 unter dem Namen „Mathies“. Die Herkunft ist nur am Text erkennbar. Bei 45d808e steht „agy: agy:“ doppelt, weil `of.js:92` das Kürzel immer davorsetzt.
- **Vorschlag:** Git-Autor pro Agent setzen und ein vorhandenes „agy:“ nicht noch einmal ergänzen.
- **Aufwand:** klein. **Sicherheit:** geprüft.

### 4.8 Kosten und Qualität im Hub
Aus `tools/oathfilter-hub/statistik.jsonl`, nur Code-Aufträge:

| Modell | Aufträge | Tokens | nachgebessert |
|---|---|---|---|
| Claude Opus | 9 | 30,3 Mio. | 8 |
| Claude Haiku | 7 | 15,0 Mio. | 0 |
| Claude Sonnet | 2 | 7,1 Mio. | 0 |
| Gemini Helium (low) | 10 | 0,7 Mio. | 0 |
| Gemini Neon (high) | 4 | 1,5 Mio. | 4 |
| Gemini Carbon (medium) | 2 | 0,3 Mio. | 2 |

- **Einordnung:** Kleine Stichprobe. Schwere Aufträge gehen vermutlich an die starken Modelle, deshalb sagt „nachgebessert“ wenig über deren Qualität. Ob Claude und Gemini Tokens gleich zählen (Cache), ist nicht geprüft.
- **Vorschlag:** Für Opus kleinere Aufträge mit genannten Dateien und Zeilen. Prüfschritte bei reinen Texten nur mit Haiku. Cache-Tokens getrennt erfassen.
- **Aufwand:** klein. **Sicherheit:** Summen geprüft, Ursache Vermutung.

### 4.9 Unversionierte Dateien
- **Beleg:** `git status` zeigt `bericht-datenpruefung.md`, `bericht-design.md`, `mockup-design.html`, `image.png` und `Mods i don't wanna see.md`. Andere Berichte sind eingecheckt.
- **Vorschlag:** Berichte einheitlich in den Vault legen statt ins öffentliche Repo. Mathies entscheidet, was mit den fünf Dateien passiert.
- **Aufwand:** klein. **Sicherheit:** geprüft.

## 5. Die 10 wichtigsten Maßnahmen

| Nr. | Maßnahme | Nutzen | Aufwand | Abschnitt |
|---|---|---|---|---|
| 1 | Nach dem Laden eines Filters in den Advanced Mode wechseln | sehr hoch: verhindert falsche Kopien | klein | 3.1 |
| 2 | Affix-Limit 12 im Spiel bestätigen, vor dem nächsten Merge | sehr hoch: betrifft jeden Export | klein | 3.4 |
| 3 | Regel-Check für Runen und Gems korrigieren | hoch: verhindert falsche Löschtipps | klein | 3.6 |
| 4 | Zeilenenden festlegen (`.gitattributes`) | hoch: Tests wieder aussagekräftig | klein | 3.5 |
| 5 | Neon-Knopf: Icon und Übersetzungen nachziehen | mittel: UI-Test wieder grün | klein | 3.3 |
| 6 | UI-Test lokal und in der CI lauffähig machen | hoch: findet Fehler wie Nr. 5 | mittel | 3.2 |
| 7 | ECC und ungenutzte MCP-Server für das Projekt abschalten | hoch: spart Kontext in jeder Sitzung | klein | 1.2, 2.2, 2.5 |
| 8 | Reservierungen technisch durchsetzen, T-001 klären | mittel: weniger Kollisionen | klein bis mittel | 4.2, 4.3 |
| 9 | Regel-Widersprüche und veraltete Agent-Anleitungen bereinigen | mittel: weniger Fehlentscheidungen | klein | 4.1, 4.6 |
| 10 | Screenshot-Prüfung um die fehlenden Bedingungen ergänzen | mittel: richtige Antworten im Item-Check | mittel | 3.7 |

### Entscheidungen für Mathies
1. Woher stammt das Affix-Limit 12? Gibt es einen Test im Spiel?
2. Darf ECC für dieses Projekt abgeschaltet werden?
3. Dürfen `.github/`, `.claude/` und `of.js` für die Maßnahmen 6, 8 und 9 einmalig freigegeben werden?
4. Gehören Berichte in den Vault oder ins öffentliche Repo?

### Nicht geprüft
- Verhalten im Spiel, Cloudflare Worker und Datenbank, rechtliche Seiten.
- Live-Seite und GitHub-Einstellungen.
- Inhalte der einzelnen Skills, Qualität der Übersetzungen, der Hub-Server nur stichprobenartig.
