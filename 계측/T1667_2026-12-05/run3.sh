#!/usr/bin/env bash
# run3.sh <태그> <날수> <판틀 ours|t1632> [추가 env ...]  — 호출 센 탐침(probe.js)만 싣는다. 제품 코드 무변.
set -u
export NODE_PATH=/tmp/t1636nm/node_modules
TAG="$1"; DAYS="$2"; KIND="$3"; shift 3
ROOT=/home/user/Mini; OUT=$ROOT/계측/T1667_2026-12-05/runs; RC=/tmp/t67rc-$TAG; T=/tmp/t67tmp-$TAG
mkdir -p "$OUT" "$RC"; rm -rf "$T"; mkdir -p "$T"; rm -f "$OUT/$TAG.probe.jsonl" "$OUT/$TAG.done"
NO="--max-old-space-size=6144 --require $ROOT/계측/T1667_2026-12-05/probe.js"
t0=$(date +%s)
if [ "$KIND" = ours ]; then
  ENVS="VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T1499_VCLOCK_WALK=1 T1502_ACT_FIX=1 T1243_FARM_ON=1 T1560_CLEAR_WHEN=1 T1606_CLEAR_SMOOTH=1 $*"
  ( cd "$ROOT" && env $ENVS TMPDIR="$T" T1667_OUT="$OUT/$TAG.probe.jsonl" NODE_OPTIONS="$NO" \
    node scripts/server-baseline-check.js --make "$OUT/$TAG.json" --days $DAYS --seeds 1020 --par 1 --vclock --route-cache "$RC" > "$OUT/$TAG.out" 2>&1 )
else
  FW="T1331_BEAST_SCALE=5000,T1243_FARM_ON=1,T1316_BODY_CLOCK=1,T1316_SUBSTEP=1,T1326_HUNT_CLOCK=1,T1351_MINE_CLOCK=1,T1195_HUNT_REAL=1,T1331_BEAST_BODY=1,T1393_HUNT_CHASE=1,T1432_NPC_DEATH=1"
  for kv in "$@"; do FW="$FW,$kv"; done
  ( cd "$ROOT" && env VILLAGE_CARAVAN_MAX=60 VILLAGE_NPC_CAP=Infinity TMPDIR="$T" T1667_OUT="$OUT/$TAG.probe.jsonl" NODE_OPTIONS="$NO" \
    node scripts/t1331-run.js "$OUT/$TAG.d" $TAG hanbando 1020 $DAYS --env "$FW" > "$OUT/$TAG.out" 2>&1 )
fi
rc=$?
echo "$rc $(( $(date +%s) - t0 ))" > "$OUT/$TAG.done"
rm -rf "$T"
