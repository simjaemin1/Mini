#!/usr/bin/env bash
# T1749 밭 세계 판틀 — S16 T1682 run82.sh 의 FW + T1683_HAND_HOURS=1(T1697 판틀) · 몸 무제한 · 시드 1020 · 가상 시계(t1331-run) · 관찰기 t1696
# 쓰기: run.sh <팔> <날> [더할 K=V ...]   (코드 = /home/user/wt-farm · S16 가지 52691a388 + bronze-chain c26f64c15 합침)
set -u
ARM=$1; DAYS=$2; shift 2
ROOT=/home/user/wt-farm; OUT=/home/user/t1757
FW="T1331_BEAST_SCALE=5000,T1243_FARM_ON=1,T1316_BODY_CLOCK=1,T1316_SUBSTEP=1,T1326_HUNT_CLOCK=1,T1351_MINE_CLOCK=1,T1195_HUNT_REAL=1,T1331_BEAST_BODY=1,T1393_HUNT_CHASE=1,T1432_NPC_DEATH=1"
FW="$FW,T1560_CLEAR_WHEN=1,T1606_CLEAR_SMOOTH=1,T1297_BIRTH_FOOD=1,T1306_BIRTH_GRADE=1,T1683_HAND_HOURS=1"
for kv in "$@"; do FW="$FW,$kv"; done
T=/tmp/t49tmp-$ARM; rm -rf "$T"; mkdir -p "$T" "$OUT"
t0=$(date +%s)
( cd "$ROOT" && env VILLAGE_CARAVAN_MAX=60 VILLAGE_NPC_CAP=Infinity TMPDIR="$T" T1696_OUT="$OUT/$ARM.obs.json" T1757_COHORT_OUT="$OUT/$ARM.cohort.json" \
  NODE_OPTIONS="--max-old-space-size=6144 --require $ROOT/scripts/t1696-bronze-observe.cjs --require /home/user/t1749/cohort-hook.cjs" \
  node scripts/t1331-run.js "$OUT/$ARM.d" $ARM hanbando 1020 $DAYS --env "$FW" > "$OUT/$ARM.out" 2>&1 )
echo "$? $(( $(date +%s) - t0 )) $FW" > "$OUT/$ARM.done"
rm -rf "$T"
