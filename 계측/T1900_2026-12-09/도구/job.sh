#!/bin/bash
# 한 판: job.sh <ROOT> <seed> <days> <TAG> [ENV=1 ...] — T1684 진단판 판틀(길 손잡이 끔 · 끔 팔과 같은 조건) + 손잡이 여럿
ROOT=$1; SEED=$2; DAYS=$3; TAG=$4; shift 4; PROBE=${PROBE:-t1684-wood-probe}
D=/home/user/Mini/계측/T1900_2026-12-09/도구
SCR=/tmp/claude-0/-home-user-Mini/b974b8f6-c501-5b5c-a220-25e315e676d5/scratchpad/t1900/$TAG; OUT=$D/runs/$TAG
mkdir -p "$SCR" "$OUT"; cd $ROOT
unset T1440_ROAD_RULE T1466_ROAD_FAST T1492_ROAD_SLICE T1423_NO_BUILD T1203_CREW_ROSTER T537_SHORTCUT T1545_JOB_SCALE T1722_SITE_NEED T1684_SW T1769_K_FOOD_MARG T1769_BIRTH_IN_K T1783_K_FIELD_FULL T1207_TERR_REAL
for kv in "$@"; do export "$kv"; done
export VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=${T400_BUILD_ACT:-1} T745_VCLOCK=1 T699_ROUTE_CACHE=/tmp/durango-route-cache
export T577_DIR=$SCR T577_TAG=$TAG T577_PAR=1 T1593_POP_OUT=$OUT/pop.json T1684_POP_OUT=$OUT/pop.json
export NODE_OPTIONS="--max-old-space-size=6144 --require $ROOT/scripts/t745-vclock.js --require $ROOT/scripts/$PROBE.js"
node scripts/t577-server-run.js $DAYS $SEED > $SCR/run.out 2>&1; RC=$?
tail -c 3000 $SCR/run.out > $OUT/run.tail.txt
rm -f $SCR/*.db $SCR/*.db-wal $SCR/*.db-shm
exit $RC
