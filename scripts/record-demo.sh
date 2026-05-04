#!/usr/bin/env bash
# Record demo asciicast and convert to GIF.
# Requires: asciinema, agg, valid .env with ANTHROPIC_KEY, smoke.sh passing first.

set -euo pipefail

cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  echo "ERROR: .env missing." >&2
  exit 2
fi

if ! command -v asciinema >/dev/null 2>&1; then
  echo "ERROR: asciinema not installed. brew install asciinema" >&2
  exit 2
fi

if ! command -v agg >/dev/null 2>&1; then
  echo "ERROR: agg not installed. brew install agg" >&2
  exit 2
fi

mkdir -p assets

CAST=assets/demo.cast
GIF=assets/demo.gif
TOPIC="${DEMO_TOPIC:-Por qué los devs LATAM aprenden inglés antes que matemáticas}"

if [ -f "$CAST" ]; then
  echo "Existing $CAST found. Delete or rename before re-recording." >&2
  exit 1
fi

echo "Recording demo. Inside the recording shell, run:"
echo "  npm run example:loop -- \"$TOPIC\""
echo "Then type 'exit' to stop recording."
echo ""
read -p "Press ENTER to start recording..."

asciinema rec "$CAST" --idle-time-limit 2 --title "Agent Swarm Starter — 3 agents in action"

echo ""
echo "Recording saved: $CAST"
echo "Converting to GIF: $GIF"

agg "$CAST" "$GIF" --speed 2 --theme monokai

SIZE=$(du -k "$GIF" | cut -f1)
echo ""
echo "DONE."
echo "  cast: $CAST"
echo "  gif:  $GIF (${SIZE}KB)"

if [ "$SIZE" -gt 5120 ]; then
  echo "WARN: GIF >5MB. Consider re-recording shorter or speed=3." >&2
fi
