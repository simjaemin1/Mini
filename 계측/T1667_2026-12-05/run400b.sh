#!/usr/bin/env bash
# T1667 정본 판 — T1632 A 팔 판틀(t1331-run · 몸 무제한 · 밭 세계) × 400날 + 관찰기 lib-t1655-obs.js. 제품 코드 무변.
set -u
export NODE_PATH=/tmp/t1636nm/node_modules
ROOT=/home/user/Mini; OUT=$ROOT/계측/T1667_2026-12-05/runs400bb; T=/tmp/t67tmp-400b; rm -rf "$T"; mkdir -p "$T" "$OUT"
FW="T1331_BEAST_SCALE=5000,T1243_FARM_ON=1,T1316_BODY_CLOCK=1,T1316_SUBSTEP=1,T1326_HUNT_CLOCK=1,T1351_MINE_CLOCK=1,T1195_HUNT_REAL=1,T1331_BEAST_BODY=1,T1393_HUNT_CHASE=1,T1432_NPC_DEATH=1"
t0=$(date +%s)
( cd "$ROOT" && env VILLAGE_CARAVAN_MAX=60 VILLAGE_NPC_CAP=Infinity TMPDIR="$T" T1655_OBS="$OUT" T1539_OBS="$OUT" T1547_OBS="$OUT" T1606_OBS="$OUT" T1539_ARM=inf400 T1655_SAVE_EVERY=100 T1655_LIGHT=1 \
  NODE_OPTIONS="--max-old-space-size=6144 --require $ROOT/scripts/lib-t1655-obs.js" \
  node scripts/t1331-run.js "$OUT/inf400.d" inf400 hanbando 1020 400 --env "$FW" > "$OUT/inf400.out" 2>&1 )
echo "$? $(( $(date +%s) - t0 ))" > "$OUT/inf400.done"
