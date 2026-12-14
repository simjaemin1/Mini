#!/usr/bin/env bash
# T1779 판틀 — T1757 run57.sh env 그대로를 t1308-long-run 마디 판으로(S16 run47.sh 꼴) · 코드 = /home/user/wt-farm(S16 dd0664462 + 청동 가지 합침 · 밀지 않음)
# 쓰기: run79.sh <폴더> <팔> <날> <끊는 날 쉼표> [더할 K=V ...]   · 다시 부르면(progress.json 있음) --resume
set -u
OUT=$1; ARM=$2; DAYS=$3; CUTS=$4; shift 4
ROOT=/home/user/wt-farm; mkdir -p "$OUT/tmp"
export TMPDIR="$OUT/tmp"
if [ -f "$OUT/run/progress.json" ]; then cd "$ROOT" && exec node scripts/t1308-long-run.js --resume "$OUT/run"; fi
FW="T1331_BEAST_SCALE=5000 T1243_FARM_ON=1 T1316_BODY_CLOCK=1 T1316_SUBSTEP=1 T1326_HUNT_CLOCK=1 T1351_MINE_CLOCK=1 T1195_HUNT_REAL=1 T1331_BEAST_BODY=1 T1393_HUNT_CHASE=1 T1432_NPC_DEATH=1"
FW="$FW T1560_CLEAR_WHEN=1 T1606_CLEAR_SMOOTH=1 T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1683_HAND_HOURS=1 $*"
NO="--max-old-space-size=6144 --require /home/user/t1749/segout.cjs --require $ROOT/scripts/t1696-bronze-observe.cjs --require /home/user/t1749/cohort-hook.cjs --require /home/user/t1749/gate-hook.cjs --require $ROOT/scripts/t1331-ledger-probe.js"
cd "$ROOT" && exec env VILLAGE_CARAVAN_MAX=60 VILLAGE_NPC_CAP=Infinity T400_BUILD_ACT=0 T745_VCLOCK=1 T1331_PROBE_OUT=$OUT/probe.jsonl $FW NODE_OPTIONS="$NO" \
  node scripts/t1308-long-run.js $DAYS 1020 --dir "$OUT/run" --tag $ARM --cuts $CUTS
