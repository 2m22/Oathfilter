# Oathfilter – Claude-spezifisch

Alle gemeinsamen Regeln stehen in `AGENTS.md` (Workflow, Verbote, API-Regeln, Technik). Zuerst die lesen. Hier steht nur, was nur Claude betrifft.

## Git & Attribution
- Commit-Nachrichten und PR-Beschreibungen enden mit den Attribution-Zeilen aus dem Session-Kontext (`Co-Authored-By`, Claude-Session).
- Merge nur über den Skill `oathfilter-merge` (und nur auf Mathies' "merge" im Chat).
- Vor dem Push `git fetch`, auf `origin/test` rebasen, Tests erneut.

## API-Zugriff
- Broken-Oath-API nur per WebFetch (Shell-`curl` wird abgelehnt, nicht umgehen); Methode im Skill `broken-oath-api` bzw. `agent-guides/api-lookup.md`. WebFetch fasst zusammen und liefert kein wörtliches JSON.

## Skills
Die Skills sind die ausführliche Fassung der Anleitungen in `agent-guides/`. Bei Abweichung gilt der Repo-Stand; Abweichung nennen und Skill nachziehen.
`oathfilter-vault` (Start/Ende jeder Aufgabe), `oathfilter-aendern`, `broken-oath-patch`, `oathfilter-dropsim`, `bofilter-regeln`, `broken-oath-api`, `oathfilter-merge`, `oathfilter-worker`, `oathfilter-logauswertung`.

## Subagents
Read-Only-Agents ohne Rückfrage starten, wenn der Anlass passt:
- Änderung an Engine (`js/filter-engine.js` und die Module, die es re-exportiert) oder Tests → `engine-measurer`
- Änderung an UI, Texten oder `lang/*.json` → `ui-i18n-auditor`
- Neuer Patch/Hotfix oder Daten-Update → `api-checker`, bei lokalen Spieldateien zusätzlich `gamefiles-reader`
- Breite Suchen im Repo → `Explore`
- Unabhängige Prüfungen parallel. Bei reinen Doku- oder Mini-Änderungen keine Agents.
- Subagents laufen nur mit Haiku. Ausnahme `issue-triage` (`model: opus`): nur auf Anfrage, liest das Repo nur und schreibt nur auf GitHub-Issues; nie automatisch.
- Befunde vor dem Handeln selbst nachprüfen. Code und Git bleiben beim Haupt-Agenten.

## Sonstiges
- `AUDIT_REPORT.md` liegt nicht mehr im Repo (Vault: Projekt/Archiv).
- Advanced Mode (als Experte nur mitdenken): nicht bauen, einen Übergabe-Prompt liefern (Ziel, Befund, Entscheidungen, offene Fragen). Umsetzen nur auf ausdrücklichen Auftrag.
