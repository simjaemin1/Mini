#!/bin/bash
# T2029 판: run29.sh <off|on> <날>  — S16 밭 세계(k1000 저장본의 env 그대로 · 부팅) · 관찰기 T1924(몸마다 사냥 정산) + t1331-ledger-probe(무리터 줄 · T1936 덧)
ARM=$1; DAYS=$2
R=/home/user/Mini; O=${T2029_DIR:-/home/user/t2029}; mkdir -p $O
FW="VILLAGE_NPC_CAP=Infinity,T400_BUILD_ACT=0,T1331_BEAST_SCALE=5000,T1243_FARM_ON=1,T1316_BODY_CLOCK=1,T1316_SUBSTEP=1,T1326_HUNT_CLOCK=1,T1351_MINE_CLOCK=1,T1195_HUNT_REAL=1,T1331_BEAST_BODY=1,T1393_HUNT_CHASE=1,T1432_NPC_DEATH=1,T1560_CLEAR_WHEN=1,T1606_CLEAR_SMOOTH=1,T1297_BIRTH_FOOD=1,T1306_BIRTH_GRADE=1,T1683_HAND_HOURS=1,T1742_CROP_ROT=1"
[ "$ARM" = on ] && FW="$FW,T2029_BEAST_REENTER=1"
TAG=$ARM$DAYS
export VILLAGE_CARAVAN_MAX=60
rm -f $O/$TAG.obs.jsonl $O/$TAG.probe.jsonl
cd $R && env T1924_OUT=$O/$TAG.obs.jsonl \
  NODE_OPTIONS="--max-old-space-size=6144 --require $R/계측/T1924_2026-12-08/t1924-obs.cjs" \
  node scripts/t1331-run.js $O $TAG hanbando 1020 $DAYS --days-probe ${PROBE:-1,10},20,30,40,50,60,70,80,90,100,110,120 --env "$FW" > $O/$TAG.out 2>&1
echo "$TAG rc=$? $(date +%H:%M:%S)" >> $O/done.txt
rm -f $O/$TAG.db $O/$TAG.db-wal $O/$TAG.db-shm
