# Oathfilter – Shared agent rules (Claude + Antigravity)

Loot filter builder and drop simulator for the ARPG Broken Oath. Repo `2m22/Oathfilter` (public, GPL-3.0). Live: https://2m22.github.io/Oathfilter/ (`main`), test site `/test/` (`test`). Vanilla JS in `js/`, data in `data/`, libs in `vendor/`. Share links: Cloudflare Worker `oathfilter-share` + D1.
This file is the single source of truth for every AI agent working here. `CLAUDE.md` adds Claude-only details.

## Communication
- Talk to Mathies in **German**, informal, short. Result first. Site texts are **English**.
- Ask when unclear, never guess. Give honest assessments. Mark unverified facts as unverified.
- Verify facts with real sources (patch notes, wiki, API, code, game files). No RMT/shop sites.

## Workflow (all agents)
1. Read the vault note `Start.md` and the relevant notes first (see Vault).
2. Ask about anything unclear. Present a plan.
3. **Wait for Mathies' OK before ANY code change**, including small fixes and text changes.
4. Implement on branch `test` only. Never push to `main`.
5. Run `node tests/run.mjs` and the UI smoke tests. Say so if a check could not run; then the task is not done.
6. Push to `test`. Update the vault (status, decisions, open points, change log).
- `main` only when Mathies explicitly says **"merge"** (`git push origin test:main`), then update `CHANGELOG.md` (English, player-relevant only: Added / Changed / Fixed / Removed).
- Ask first before any Cloudflare Worker change that touches the database or existing routes.

## Technical rules
- Rule limit is **200**; per-rule limits: 12 named affixes, 12 bases, 12 reds, 6 not-these affixes. `BOFILTER` export must stay game-compatible: no filter/rule/author names in the in-game code.
- New UI texts need `ui3` entries in all `lang/*.json`.
- UI uses Vue, Tailwind, Lucide; keep `css/theme.css`, `css/fonts.css`. No new UI frameworks.
- Never touch legal pages. No secrets in frontend or repo. No mobile testing/adjustments.
- Never delete the user's own filter rules automatically.
- Never load data from the API per visitor. Update order: `version.json` first; ladder max every 15 min, builds/meta hourly, `game-data` only on new `game_data.patch`; use ETag. Only the public API files, never scrape game servers.
- Never read big data files (`data/*`, `CHANGELOG.md`) fully into context; use `head`, grep, or Node one-liners.
- Game files: always the main `Broken Oath` folder, never Playtest.
- Drop weight 0 means "ultra rare", not "never drops".

## Vault and docs
- Vault: `%USERPROFILE%\Desktop\ObsidianOathfilter\Oathfilter` (entry `Start.md`). Extend existing notes before creating new ones.
- Project docs mirror it: `claude/oathfilter-aktuell.md`, `claude/broken-oath-api-regeln.md`, `claude/oathfilter-drop-sim.md`.
- If vault and docs conflict, the newer verified entry wins; tell Mathies.

## Working with more than one AI
- Claude and Antigravity may work in parallel through Mathies' local hub. Its task board, reservations and handoffs are local files (`.agents/`, `of.js`) that are not part of this repo. If they exist, run `node of.js start` first, reserve files before editing, and write a short handoff when done.
- In hub runs Mathies has approved the whole plan in advance: no per-task OK needed there. Outside the hub, ask for OK before code changes as above.
- `main` is never touched by an agent. Only Mathies' explicit "merge" publishes `test` to `main`.
- Always `git pull` on `test` before starting; commit only your own files; never `git add -A`, reset, stash or force-push over another agent's work.
- Commit messages name the author (Claude: `Co-Authored-By` line; Antigravity: `Co-Authored-By: Antigravity`).
- If two agents' findings conflict, report both to Mathies; do not overwrite silently.
