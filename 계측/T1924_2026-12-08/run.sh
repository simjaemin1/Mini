#!/bin/bash
# T1924 판: run.sh <팔> <날> [덧 env]  팔 = a(㉠ 끔) | b(㉡ T1195 만) | c(㉢ 밭 세계 − T1331 · T1393 · T1432) | d(㉣ T1570 pre) | e(㉡ + T1545_JOB_SCALE)  | f(㉠ + 몸 무제한) | g(㉡ + 몸 무제한) | h(㉢ − T1195 = 밭 세계 사냥 실물 끔)
ARM=$1; DAYS=$2; XE=$3
R=/home/user/Mini; O=${T1924_DIR:-/home/user/t1924}; mkdir -p $O
FWC="T1243_FARM_ON=1,T1316_BODY_CLOCK=1,T1316_SUBSTEP=1,T1326_HUNT_CLOCK=1,T1351_MINE_CLOCK=1,VILLAGE_NPC_CAP=Infinity,T1195_HUNT_REAL=1"
case $ARM in
  a) FW="";;
  b) FW="T1195_HUNT_REAL=1";;
  c) FW="$FWC";;
  d) FW="$FWC,T1331_BEAST_BODY=1,T1331_BEAST_SCALE=5000,T1393_HUNT_CHASE=1,T1432_NPC_DEATH=1";;
  e) FW="T1195_HUNT_REAL=1,T1545_JOB_SCALE=1";;
  f) FW="VILLAGE_NPC_CAP=Infinity";;
  g) FW="VILLAGE_NPC_CAP=Infinity,T1195_HUNT_REAL=1";;
  h) FW="T1243_FARM_ON=1,T1316_BODY_CLOCK=1,T1316_SUBSTEP=1,T1326_HUNT_CLOCK=1,T1351_MINE_CLOCK=1,VILLAGE_NPC_CAP=Infinity";;
esac
[ -n "$XE" ] && FW="${FW:+$FW,}$XE"
TAG=$ARM$DAYS
export VILLAGE_CARAVAN_MAX=60
ENVARG=(); [ -n "$FW" ] && ENVARG=(--env "$FW")
rm -f $O/$TAG.obs.jsonl
cd $R && env T1924_OUT=$O/$TAG.obs.jsonl NODE_OPTIONS="--max-old-space-size=4096 --require $R/계측/T1924_2026-12-08/t1924-obs.cjs" node scripts/t1331-run.js $O $TAG hanbando 1020 $DAYS "${ENVARG[@]}" > $O/$TAG.out 2>&1
rm -f $O/$TAG.db $O/$TAG.db-wal $O/$TAG.db-shm
echo "$TAG $(date +%H:%M:%S)" >> $O/done.txt
