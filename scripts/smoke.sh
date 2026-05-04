#!/usr/bin/env bash
# Smoke test: run both examples end-to-end with real API key.
# Exit 0 if both succeed, non-zero on any failure.
# Used by CI and pre-Sprint-2 regression checks.

set -euo pipefail

cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  echo "ERROR: .env missing. Copy config-template.txt to .env and add ANTHROPIC_API_KEY." >&2
  exit 2
fi

if ! grep -qE '^ANTHROPIC_API_KEY=.+' .env || grep -qE '^ANTHROPIC_API_KEY=your-anthropic-api-credential-here' .env; then
  echo "ERROR: ANTHROPIC_API_KEY not set in .env (still placeholder)." >&2
  exit 2
fi

FAIL=0
TOPIC="${SMOKE_TOPIC:-Why LATAM devs learn English before mathematics}"

# macOS ships gtimeout via coreutils; fall back to plain run if unavailable
_run() { if command -v gtimeout >/dev/null 2>&1; then gtimeout 120 "$@"; else "$@"; fi; }

echo "Topic: $TOPIC"
echo ""

echo "=== smoke 1/2: example:research ==="
if _run npm run example:research --silent -- "$TOPIC"; then
  echo "PASS: example:research"
else
  echo "FAIL: example:research (exit $?)" >&2
  FAIL=1
fi

echo ""
echo "=== smoke 2/2: example:loop ==="
if _run npm run example:loop --silent -- "$TOPIC"; then
  echo "PASS: example:loop"
else
  echo "FAIL: example:loop (exit $?)" >&2
  FAIL=1
fi

echo ""
if [ "$FAIL" -eq 0 ]; then
  echo "SMOKE OK"
  exit 0
else
  echo "SMOKE FAILED" >&2
  exit 1
fi
