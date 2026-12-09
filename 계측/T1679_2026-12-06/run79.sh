#!/usr/bin/env bash
# T1679 판 — run400b.sh 와 같은 판틀(T1632 A · t1331-run · 몸 무제한 · 개간 끔 · 시드 1020) + 관찰기 T1679_OBS=1 (제품 코드 무변).
# 쓰기: run79.sh <out> <days> [check]
set -u
export NODE_PATH=/tmp/t1636nm/node_modules
ROOT=/home/user/Mini; OUT=$1; DAYS=$2; T=/tmp/t79tmp-$$; rm -rf "$T"; mkdir -p "$T" "$OUT"
FW="T1331_BEAST_SCALE=5000,T1243_FARM_ON=1,T1316_BODY_CLOCK=1,T1316_SUBSTEP=1,T1326_HUNT_CLOCK=1,T1351_MINE_CLOCK=1,T1195_HUNT_REAL=1,T1331_BEAST_BODY=1,T1393_HUNT_CHASE=1,T1432_NPC_DEATH=1"
CHK=0; [ "${3:-}" = "check" ] && CHK=1
t0=$(date +%s)
( cd "$ROOT" && env VILLAGE_CARAVAN_MAX=60 VILLAGE_NPC_CAP=Infinity TMPDIR="$T" T1655_OBS="$OUT" T1539_OBS="$OUT" T1547_OBS="$OUT" T1606_OBS="$OUT" T1539_ARM=inf400 T1655_SAVE_EVERY=100 T1655_LIGHT=1 T1679_OBS=1 T1679_CHECK=$CHK \
  NODE_OPTIONS="--max-old-space-size=6144 --require $ROOT/scripts/lib-t1655-obs.js" \
  node scripts/t1331-run.js "$OUT/inf400.d" inf400 hanbando 1020 $DAYS --env "$FW" > "$OUT/inf400.out" 2>&1 )
echo "$? $(( $(date +%s) - t0 ))" > "$OUT/inf400.done"
