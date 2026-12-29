#!/usr/bin/env bash
# Build the Chrome Web Store upload zip for Omar AI.
# Usage: bash scripts/package.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="$(python3 -c "import json;print(json.load(open('$ROOT/manifest.json'))['version'])")"
OUT="$ROOT/dist/omar-ai-$VERSION.zip"

mkdir -p "$ROOT/dist"
rm -f "$OUT"

cd "$ROOT"
zip -r -q "$OUT" \
  manifest.json _locales icons src \
  -x "src/__preview*" "*.DS_Store"

echo "Built: $OUT"
unzip -l "$OUT" | tail -n +4 | head -n 30
