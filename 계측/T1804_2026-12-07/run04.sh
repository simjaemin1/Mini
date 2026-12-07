#!/usr/bin/env bash
# T1804 — 밭 세계 청동 판틀(run79 env) 부팅 0 → 200 · 편성 읽기(날 100 · 150 · 200) · 인자: <팔 이름> <추가 env…>
ARM=$1; shift; OUT=/home/user/t1804/$ARM; ROOT=/home/user/wt-farm; mkdir -p $OUT/tmp
FW="T1331_BEAST_SCALE=5000 T1243_FARM_ON=1 T1316_BODY_CLOCK=1 T1316_SUBSTEP=1 T1326_HUNT_CLOCK=1 T1351_MINE_CLOCK=1 T1195_HUNT_REAL=1 T1331_BEAST_BODY=1 T1393_HUNT_CHASE=1 T1432_NPC_DEATH=1"
FW="$FW T1560_CLEAR_WHEN=1 T1606_CLEAR_SMOOTH=1 T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1683_HAND_HOURS=1 $*"
NO="--max-old-space-size=6144 --require /home/user/t1749/segout.cjs --require $ROOT/scripts/t1696-bronze-observe.cjs --require /home/user/t1804/war-hook2.cjs"
cd "$ROOT" && exec env TMPDIR=$OUT/tmp VILLAGE_CARAVAN_MAX=60 VILLAGE_NPC_CAP=Infinity T400_BUILD_ACT=0 T745_VCLOCK=1 T1804_OUT=$OUT/war.json T1804_AT=100,150,200 $FW NODE_OPTIONS="$NO" node scripts/t1308-long-run.js 200 1020 --dir "$OUT/run" --tag $ARM --cuts 100
