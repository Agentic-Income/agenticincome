#!/usr/bin/env bash
# Wrapper: see kits/publish.mjs for options (--dry-run, --only, --update).
set -euo pipefail
exec node "$(dirname "$0")/publish.mjs" "$@"
