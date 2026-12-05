#!/bin/sh
# Serve the repo so the static apps can fetch content/*.json and stream audio.
set -eu
cd "$(dirname "$0")/.."
PORT="${1:-8000}"
exec python3 scripts/serve.py "$PORT"
