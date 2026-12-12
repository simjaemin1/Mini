#!/usr/bin/env bash
# T1651 village 런처 — run.sh <태그> <날> ; 끝나면 runs/<태그>.done 에 "rc 초" . 제품 코드 무변. 실제 시계(--vclock 없음) · 하루 24분 · 몸 다 선.
# 몸 다 선 = 판 자 `--body-day --bodies all --farm-clock`(하루 24분 · 몸 상한 Infinity · 집 켬 · 밭 T1243 · 시계 넷)
#           + 사냥 몸 넷(T1195 · T1331 · T1393 · T1432 · 짐승 5000) + 나무꾼 · 어부 · 채집 몸(T325 · T312 · T347 · T1502) + T1636 의 개간 둘(T1560 · T1606)
set -u
export NODE_PATH=/tmp/t1636nm/node_modules
TAG="$1"; DAYS="$2"
ROOT=/home/user/Mini; OUT="$ROOT/계측/T1651_2026-12-05/village"; RC="/tmp/t1651-route-cache"
mkdir -p "$OUT/runs" "$RC"; T="/tmp/t1651-tmp/$TAG"; rm -rf "$T"; mkdir -p "$T"
ENVS="T1195_HUNT_REAL=1 T1331_BEAST_BODY=1 T1393_HUNT_CHASE=1 T1432_NPC_DEATH=1 T1331_BEAST_SCALE=5000 T325_WOOD_ACT=1 T312_FISH_ACT=1 T347_FORAGE_ACT=1 T1502_ACT_FIX=1 T1560_CLEAR_WHEN=1 T1606_CLEAR_SMOOTH=1 ${T1651_EXTRA:-}"
t0=$(date +%s)
( cd "$ROOT" && env $ENVS TMPDIR="$T" T1651_OBS="$OUT/runs" T1651_TAG="$TAG" \
  NODE_OPTIONS="--max-old-space-size=6144 --require $ROOT/scripts/lib-t1651-obs.js" \
  node scripts/server-baseline-check.js --make "$OUT/runs/$TAG.json" --days "$DAYS" --seeds 1020 --par 1 --body-day --bodies all --farm-clock --route-cache "$RC" ${T1651_FLAGS:-} > "$OUT/runs/$TAG.out" 2>&1 )
rc=$?
lg=$(ls "$T"/sbc-*/sbc-1020.log 2>/dev/null | head -1); [ -n "$lg" ] && cp "$lg" "$OUT/runs/$TAG.log"
echo "$rc $(( $(date +%s) - t0 ))" > "$OUT/runs/$TAG.done"
rm -rf "$T"
