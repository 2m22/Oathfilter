# Oathfilter – Arbeitsregeln

## Branch & Release
- Arbeite ausschließlich auf dem Branch `test`. Nie direkt auf `main`, außer ausdrücklich angewiesen.
- Fast-Forward-Merge nur auf `"merge"`: `git push origin test:main`.
- `CHANGELOG.md` (Englisch, nur spielerrelevant: `Added` / `Changed` / `Fixed` / `Removed`) nur beim Merge pflegen und die neuen Einträge kurz nennen.
- Commit-Nachrichten enden mit den Attribution-Zeilen (`Co-Authored-By`, Claude-Session).

## Stack, UI & Dateien
- UI/Styling nutzt **Vue**, **Tailwind** und **Lucide**; bestehende Strukturen sowie `css/theme.css` und `css/fonts.css` respektieren und keine fremden UI-Frameworks einführen.
- Rechtliche Bereiche (Impressum, Privacy, Legal) niemals anfassen.
- Große Spieldaten- oder Affix-Dateien nie komplett in den Kontext lesen; Struktur und Einträge gezielt per `head` oder Node-Einzeiler prüfen.
- `CHANGELOG.md` und `AUDIT_REPORT.md` sind groß: nicht komplett lesen, nur gezielt per Grep/Zeilenbereich.

## Format, Limits & Tests
- `BOFILTER`-Export strikt spielkompatibel halten: keine Filter-, Regel- oder Autorennamen in den Ingame-Code schreiben (Namen nur in `localStorage` und Share-Daten).
- Das Filter-Limit von 200 Regeln sowie pro-Regel-Limits aus Patch 87 beachten; unbestätigte Spiel- oder Formatdetails klar als solche kennzeichnen statt zu raten.
- Nach Änderungen Syntax-Checks und `tests/run.mjs` ausführen.

## Broken-Oath-API (Regeln des Entwicklers, Details: Projekt-Doc `claude/broken-oath-api-regeln.md`)
- Die Seite ruft die API nicht zur Laufzeit ab; Spieldaten sind eingebaut (lokale Spieldateien bzw. gecachte API-Stände). Nie pro Besucher von `api.playbrokenoath.com` laden.
- Beim Aktualisieren: erst `version.json`; Ladder höchstens alle 15 min, Builds/Meta höchstens stündlich, `game-data` nur bei neuem `game_data.patch`; ETag/`If-None-Match` nutzen.
- Nur die API-Dateien verwenden, nie Spielserver, Login oder In-Game-Ladder scrapen. Keine Heldendaten einer realen Person zuordnen.
- Seite zeigt Credit "Data: Broken Oath public API" (mit Link zum Spiel) und stellt sich nicht als offiziell dar ("A fan project, not official data").

## Subagents
Diese Read-Only-Agents ohne Rückfrage starten, wenn der Anlass passt:
- Änderung an der Engine (`js/filter-engine.js` und die Engine-Module, die es re-exportiert) oder Tests → `engine-measurer`
- Änderung an UI, Texten oder `lang/*.json` → `ui-i18n-auditor`
- Neuer Patch/Hotfix oder Daten-Update → `api-checker`, bei lokalen Spieldateien zusätzlich `gamefiles-reader`
- Unabhängige Prüfungen parallel. Bei reinen Doku- oder Mini-Änderungen keine Agents.
- Breite Suchen im Repo (wo wird X benutzt, welche Dateien betrifft Y) → Agent `Explore` (Haiku, nur lesend), damit Dateiinhalte nicht im Hauptkontext landen.
- Subagents laufen nur mit Haiku (`model: haiku`), auch beim Aufruf kein anderes Modell wählen.
- Ausnahme `issue-triage` (`model: opus`, auf ausdrücklichen Wunsch von Mathies): nur auf Anfrage (Issues lesen, triagieren, taggen, nach einem Fix pflegen), nie automatisch. Liest das Repo nur und schreibt ausschließlich auf GitHub-Issues; Code und Git bleiben beim Haupt-Agenten.
- Befunde vor dem Handeln selbst nachprüfen. Code und Git bleiben beim Haupt-Agenten.

## Kommunikation
- Seitentexte auf Englisch, Antworten an Mathies auf Deutsch, kurz und knapp.
- Änderungen direkt ausführen, nicht erst fragen.
- Plugin `ponytail` ist für dieses Projekt aktiviert (`.claude/settings.json`); kleine Änderungen minimal halten, Diffs prüfen. Sicherheits- und Datenverlust-Prüfungen bleiben immer erhalten.
