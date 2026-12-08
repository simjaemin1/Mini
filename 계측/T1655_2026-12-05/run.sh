#!/usr/bin/env bash
# T1655 런처: run.sh <태그> <코드뿌리> <관찰기|none>  (400날 vclock · T1636 v400 과 같은 env). 제품 코드 무변.
set -u
export NODE_PATH=/tmp/t1636nm/node_modules
TAG="$1"; ROOT="$2"; OBS="$3"
OUT=/home/user/Mini/계측/T1655_2026-12-05; RC=/tmp/t55rc-$TAG
mkdir -p "$OUT/runs" "$RC"; T=/tmp/t55tmp-$TAG; rm -rf "$T"; mkdir -p "$T"
ENVS="VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T1499_VCLOCK_WALK=1 T1502_ACT_FIX=1 T1243_FARM_ON=1 T1560_CLEAR_WHEN=1 T1606_CLEAR_SMOOTH=1"
NO="--max-old-space-size=6144"; [ "$OBS" != none ] && NO="$NO --require $OBS"
t0=$(date +%s)
( cd "$ROOT" && env $ENVS TMPDIR="$T" T1539_OBS="$OUT/runs" T1547_OBS="$OUT/runs" T1636_OBS="$OUT/runs" T1655_OBS="$OUT/runs" T1539_ARM="$TAG" \
  NODE_OPTIONS="$NO" \
  node scripts/server-baseline-check.js --make "$OUT/runs/$TAG.json" --days 400 --seeds 1020 --par 1 --vclock --route-cache "$RC" > "$OUT/runs/$TAG.out" 2>&1 )
rc=$?
lg=$(ls "$T"/sbc-*/sbc-1020.log 2>/dev/null | head -1); [ -n "$lg" ] && cp "$lg" "$OUT/runs/$TAG.log"
echo "$rc $(( $(date +%s) - t0 ))" > "$OUT/runs/$TAG.done"
rm -rf "$T"
