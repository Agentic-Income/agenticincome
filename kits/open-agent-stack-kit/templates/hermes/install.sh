#!/usr/bin/env bash
# Inspect-first installer for Hermes Agent (control 1: never pipe a download into a shell).
# Step 1:  ./install.sh            downloads the upstream installer and prints its SHA-256
# Step 2:  read hermes-install.sh
# Step 3:  ./install.sh --run      runs the file you read (and only that file)
# Optional: EXPECTED_SHA256=<hash> ./install.sh --run   refuses to run if the file changed since you read it
set -euo pipefail
URL="https://hermes-agent.nousresearch.com/install.sh"
FILE="hermes-install.sh"

if [[ "${1:-}" != "--run" ]]; then
  curl -fsSL "$URL" -o "$FILE"
  echo "Downloaded $URL -> $FILE"
  echo "SHA-256: $(sha256sum "$FILE" 2>/dev/null | cut -d' ' -f1 || shasum -a 256 "$FILE" | cut -d' ' -f1)"
  echo
  echo "Read it now:  less $FILE"
  echo "Then run:     EXPECTED_SHA256=<the hash above> ./install.sh --run"
  exit 0
fi

[[ -f "$FILE" ]] || { echo "No $FILE yet. Run ./install.sh first and read the file."; exit 1; }
ACTUAL="$(sha256sum "$FILE" 2>/dev/null | cut -d' ' -f1 || shasum -a 256 "$FILE" | cut -d' ' -f1)"
if [[ -n "${EXPECTED_SHA256:-}" && "$ACTUAL" != "$EXPECTED_SHA256" ]]; then
  echo "Refusing to run: $FILE changed since you read it ($ACTUAL != $EXPECTED_SHA256)."; exit 1
fi
bash "$FILE"
echo
echo "Next: open a new shell, then run  hermes doctor  and follow SETUP.md (backend: {{backend}})."
