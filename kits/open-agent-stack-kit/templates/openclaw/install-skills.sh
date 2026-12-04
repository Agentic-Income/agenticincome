#!/usr/bin/env bash
# Registers every kit skill with OpenClaw from the local folder (no registry download).
set -euo pipefail
cd "$(dirname "$0")"
for d in skills/*/; do
  name="$(basename "$d")"
  echo "openclaw skills install ./$d --as $name"
  openclaw skills install "./$d" --as "$name"
done
