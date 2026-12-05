#!/bin/sh
# Publish an over-the-air update: exports the JS bundle into api/updates/<runtimeVersion>/<timestamp>.
# Commit and push; when Render redeploys the API, phones download it on next app open.
set -e
cd "$(dirname "$0")/.."
# runtimeVersion is pinned in app.json so several APK versions share one update channel
RV=$(node -p "const e=require('./app.json').expo; typeof e.runtimeVersion==='string' ? e.runtimeVersion : e.version")
TS=$(node -p "Date.now()")
OUT=../api/updates/$RV/$TS
npx expo export --platform android --output-dir "$OUT"
npx expo config --type public --json > "$OUT/expoConfig.json"
ls -1d ../api/updates/$RV/*/ | sort | head -n -3 | xargs -r rm -rf
echo "Update $RV/$TS ready. git add ../api/updates && git commit && git push"
