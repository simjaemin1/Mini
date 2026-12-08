#!/usr/bin/env bash
# 끔 = 종전 바이트: T1632 A 판틀(T1560 · T1606 · 출생 문 끔 = T1679 판) 60날 · 관찰기 없음. offrun.sh <out> <팔> <ROOT>
set -u; export NODE_PATH=/tmp/t1636nm/node_modules
OUT=$1; ARM=$2; ROOT=$3; T=/tmp/t82off-$ARM-$$; rm -rf "$T"; mkdir -p "$T" "$OUT"
FW="T1331_BEAST_SCALE=5000,T1243_FARM_ON=1,T1316_BODY_CLOCK=1,T1316_SUBSTEP=1,T1326_HUNT_CLOCK=1,T1351_MINE_CLOCK=1,T1195_HUNT_REAL=1,T1331_BEAST_BODY=1,T1393_HUNT_CHASE=1,T1432_NPC_DEATH=1"
( cd "$ROOT" && env VILLAGE_CARAVAN_MAX=60 VILLAGE_NPC_CAP=Infinity TMPDIR="$T" NODE_OPTIONS="--max-old-space-size=6144" node scripts/t1331-run.js "$OUT/$ARM.d" $ARM hanbando 1020 60 --env "$FW" > "$OUT/$ARM.out" 2>&1 )
echo $? > "$OUT/$ARM.done"; rm -rf "$T"
