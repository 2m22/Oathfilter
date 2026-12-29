# Guide: change workflow (features, bugfixes, UI, texts)
Rules: `AGENTS.md`. This is the step list.
1. Read the vault (`Start.md`, open points, matching notes). Pull `test` first: only 1 agent writes at a time, but the other may have pushed before.
2. Read only the affected places. Never whole big data/affix files, `CHANGELOG.md`.
3. Get Mathies' OK for the plan (hub runs: plan already approved).
4. For bugs and new logic write a failing test first.
5. Change small. For refactors compare filter codes before/after byte-exact.
6. Check:
```
node tests/run.mjs
node tools/i18n.mjs check
node tests/ui-smoke.mjs     # exit 2 = skipped, NOT passed
node tests/bz-measure.mjs   # for build import / engine changes
```
Libraries are in `vendor/`. Repeat a single flaky failure once. Re-run only what failed while fixing.
7. Fetch, rebase on `origin/test`, re-run tests, push to `test` only.
8. Report: commit, test numbers from this run, before/after, what was not checked. Update the vault.
Extra rules: new UI texts English with `ui3` in all languages except Thai; no new static `style` attributes; new hosts into the CSP; lists alphabetical; the site never calls the API at runtime.
