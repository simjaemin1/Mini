#!/bin/bash
# T2024 판: T1936 ㉮ 판틀(S16 밭 세계 env · 부팅 · 120날) + 관찰기 T2024(맨 앞) · T1924 — 지금 가지 코드(main 합침 · food 켬 기본 · T1936_HUNT_SEEN 켬 기본)
DAYS=${1:-120}; R=/home/user/Mini; O=/home/user/t2024; mkdir -p $O
FW="VILLAGE_NPC_CAP=Infinity,T400_BUILD_ACT=0,T1331_BEAST_SCALE=5000,T1243_FARM_ON=1,T1316_BODY_CLOCK=1,T1316_SUBSTEP=1,T1326_HUNT_CLOCK=1,T1351_MINE_CLOCK=1,T1195_HUNT_REAL=1,T1331_BEAST_BODY=1,T1393_HUNT_CHASE=1,T1432_NPC_DEATH=1,T1560_CLEAR_WHEN=1,T1606_CLEAR_SMOOTH=1,T1297_BIRTH_FOOD=1,T1306_BIRTH_GRADE=1,T1683_HAND_HOURS=1,T1742_CROP_ROT=1"
TAG=b$DAYS; export VILLAGE_CARAVAN_MAX=60
rm -f $O/$TAG.*
cd $R && env T2024_OUT=$O/$TAG.t2024.jsonl T1924_OUT=$O/$TAG.obs.jsonl \
  NODE_OPTIONS="--max-old-space-size=6144 --require $R/계측/T2024_2026-12-09/t2024-obs.cjs --require $R/계측/T1924_2026-12-08/t1924-obs.cjs" \
  node scripts/t1331-run.js $O $TAG hanbando 1020 $DAYS --days-probe 1,10,20,30,40,50,60,70,80,90,100,110,120 --env "$FW" > $O/$TAG.out 2>&1
echo "$TAG rc=$? $(date +%H:%M:%S)" >> $O/done.txt
rm -f $O/$TAG.db $O/$TAG.db-wal $O/$TAG.db-shm
