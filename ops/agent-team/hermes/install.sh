#!/usr/bin/env bash
# Installs the Agentic Income lane profiles into Hermes. Every shipped cron job arrives PAUSED.
# Usage: ops/agent-team/hermes/install.sh [profile ...]   (default: all lanes)
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_SRC="$HERE/../skills/agent-handoff"
HERMES_HOME="${HERMES_HOME:-$HOME/.hermes}"
command -v hermes >/dev/null || { echo "hermes CLI not found: https://hermes-agent.nousresearch.com/docs"; exit 1; }

profiles=("$@")
[ ${#profiles[@]} -eq 0 ] && profiles=($(ls "$HERE/profiles"))

for p in "${profiles[@]}"; do
  src="$HERE/profiles/$p"; dst="$HERMES_HOME/profiles/$p"
  [ -d "$src" ] || { echo "unknown profile: $p"; exit 1; }
  if [ ! -d "$dst" ]; then hermes profile create "$p"; fi
  # Distribution-owned files only. memories/, sessions/, .env and mcp-tokens/ stay untouched.
  cp "$src/SOUL.md" "$src/distribution.yaml" "$dst/"
  [ -f "$dst/config.yaml" ] && [ "${FORCE_CONFIG:-0}" != "1" ] \
    && echo "  $p: keeping existing config.yaml (FORCE_CONFIG=1 to replace)" \
    || cp "$src/config.yaml" "$dst/config.yaml"
  mkdir -p "$dst/skills" "$dst/cron"
  rm -rf "$dst/skills/agent-handoff" && cp -R "$SKILL_SRC" "$dst/skills/agent-handoff"
  if [ ! -f "$dst/cron/jobs.json" ]; then
    # Ship paused: nothing runs until Frank resumes it with `$p cron resume <id>`.
    python3 - "$src/cron/jobs.json" "$dst/cron/jobs.json" <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))
for j in d["jobs"]: j["paused"] = True
json.dump(d, open(sys.argv[2], "w"), indent=2)
PY
    # Belt and braces: pause through the scheduler too, in case the field name differs by version.
    for id in $(python3 -c 'import json,sys;print(" ".join(j["id"] for j in json.load(open(sys.argv[1]))["jobs"]))' "$src/cron/jobs.json"); do
      "$p" cron pause "$id" >/dev/null 2>&1 || echo "  $p: confirm $id is paused with '$p cron list'"
    done
  else
    echo "  $p: cron/jobs.json exists; merge by hand or use 'hermes profile update'"
  fi
  echo "installed $p -> $dst"
done
cat <<'MSG'

Next, per profile:
  1. <profile> setup                      # model + provider
  2. edit ~/.hermes/profiles/<profile>/.env  # keys listed in distribution.yaml
  3. <profile> mcp login linear    # and notion / stripe / polar / taplio where configured
  4. <profile> cron list           # all jobs show paused
  5. <profile> cron run <id>       # one dry run, read the output, then resume
MSG
