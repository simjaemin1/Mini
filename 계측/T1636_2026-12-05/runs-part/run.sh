#!/usr/bin/env bash
# T1636 런처 — 한 판: run.sh <태그> <날> <vclock|real> ; 끝나면 runs/<태그>.done 에 "rc 초" 를 적는다. 제품 코드 무변.
# 공통 env = T1623 'on' 팔과 같다. real = --vclock 없이 + VILLAGE_DAY_MS=1440000(운영 하루 24분 벽시계).
set -u
export NODE_PATH=/tmp/t1636nm/node_modules
TAG="$1"; DAYS="$2"; MODE="$3"
ROOT=/home/user/Mini; OUT="$ROOT/계측/T1636_2026-12-05/runs-part"; RC="$OUT/route-cache"
mkdir -p "$OUT/runs" "$OUT/tmp" "$RC"; T="$OUT/tmp/$TAG"; rm -rf "$T"; mkdir -p "$T"
ENVS="VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T1499_VCLOCK_WALK=1 T1502_ACT_FIX=1 T1243_FARM_ON=1 T1560_CLEAR_WHEN=1 T1606_CLEAR_SMOOTH=1"
VF="--vclock"; if [ "$MODE" = real ]; then VF=""; ENVS="$ENVS VILLAGE_DAY_MS=1440000"; fi
t0=$(date +%s)
( cd "$ROOT" && env $ENVS TMPDIR="$T" T1539_OBS="$OUT/runs" T1547_OBS="$OUT/runs" T1636_OBS="$OUT/runs" T1539_ARM="$TAG" \
  NODE_OPTIONS="--max-old-space-size=6144 --require $ROOT/scripts/lib-t1636-obs.js" \
  node scripts/server-baseline-check.js --make "$OUT/runs/$TAG.json" --days "$DAYS" --seeds 1020 --par 1 $VF --route-cache "$RC" > "$OUT/runs/$TAG.out" 2>&1 )
rc=$?
lg=$(ls "$T"/sbc-*/sbc-1020.log 2>/dev/null | head -1); [ -n "$lg" ] && cp "$lg" "$OUT/runs/$TAG.log"
echo "$rc $(( $(date +%s) - t0 ))" > "$OUT/runs/$TAG.done"
rm -rf "$T"
