#!/usr/bin/env bash
# Last step of .github/workflows/patch-update.yml: what happens with a checked candidate. Runs in a checkout of branch patch-auto.
#   DATA    the candidate: one commit with the new data on top of main
#   CHECKS  success, or anything else when the browser test or the visual check failed
#   LIVE    no = to test only · click = a person started it · auto = enough trial patches passed (tools/patch-trials.json)
# main is only ever moved forward, and only to the commit that was checked plus its CHANGELOG entry. Afterwards main is merged into test.
set -euo pipefail
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
R=$(mktemp); cp patch-report.json "$R"
say() { jq "$@" "$R" > "$R.new" && mv "$R.new" "$R"; }
report() { git checkout -q "$TOP"; cp "$R" patch-report.json; git commit -qam "Patch report: $(jq -r .status "$R")" || true; git push -q origin HEAD:refs/heads/patch-auto; }
TOP=$(git rev-parse HEAD)
git fetch -q origin main test

if [ "$CHECKS" != success ]; then say '.status="hand" | .hand+=["browser test or visual check failed"]'; report; exit 0; fi
# main moved on while the checks ran: an empty "seen" makes the next hourly run start over
again() { say '.status="retry" | .hash="" | .seen=""'; report; exit 0; }
[ "$(git rev-parse origin/main)" = "$(git rev-parse "$DATA^")" ] || again

git checkout -q --detach "$DATA"
if [ "$LIVE" != no ]; then
  mkdir -p tools/.patch; cp "$R" tools/.patch/report.json
  node tools/patch-auto.mjs --live "$LIVE"
  git commit -qam "CHANGELOG: patch $(jq -r .patch "$R")"
  git push -q origin HEAD:refs/heads/main || again
  # a push with this token starts no other workflow
  gh workflow run pages.yml --ref main
  say '.status="live"'
else say '.status="ready"'; fi

# test gets the same commit as a merge, so it keeps what is being built there
NEW=$(git rev-parse HEAD)
git checkout -q --detach origin/test
if git merge-base --is-ancestor "$NEW" HEAD; then :
elif ! git merge -q --no-ff -m "Patch $(jq -r .patch "$R") data from main" "$NEW"; then
  git merge --abort; say '.look+=["test has its own changes in the same places: merge the data into test by hand"]'
elif ! node tests/run.mjs > /tmp/merged.log 2>&1 || ! node tools/i18n.mjs check > /tmp/merged-i18n.log 2>&1; then
  say --arg t "$(grep -hm2 '^FAIL' /tmp/merged.log | tr '\n' ' ')" '.look+=["test was left alone, its tests fail with the new data: "+$t]'
elif git push -q origin HEAD:refs/heads/test; then gh workflow run pages.yml --ref test
else say '.look+=["test moved on meanwhile: merge the data into test by hand"]'; fi
report
