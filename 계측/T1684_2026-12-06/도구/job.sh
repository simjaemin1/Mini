#!/bin/bash
# 한 판: job.sh <OFF|ON> <seed> <days> <TAG> [EXTRA_ENV=1] — T1593 과 같은 판 조건 · 프로브만 t1684 목재 장부(PROBE=t1593-pop-probe 로 바꿔 대조 가능)
ARM=$1; SEED=$2; DAYS=$3; TAG=$4; EXTRA=$5; PROBE=${PROBE:-t1684-wood-probe}
ROOT=/home/user/Mini; D=$ROOT/계측/T1684_2026-12-06/도구
SCR=/tmp/claude-0/-home-user-Mini/b974b8f6-c501-5b5c-a220-25e315e676d5/scratchpad/t1684/$TAG; OUT=$D/runs/$TAG
mkdir -p "$SCR" "$OUT"; cd $ROOT
unset T1440_ROAD_RULE T1466_ROAD_FAST T1492_ROAD_SLICE T1423_NO_BUILD T1203_CREW_ROSTER T537_SHORTCUT
if [ "$ARM" = ON ]; then export T1440_ROAD_RULE=1 T1466_ROAD_FAST=1 T1492_ROAD_SLICE=1 T1423_NO_BUILD=1; fi
if [ -n "$EXTRA" ]; then export "$EXTRA"; fi
export VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=${T400_BUILD_ACT:-1} T745_VCLOCK=1 T699_ROUTE_CACHE=/tmp/durango-route-cache
export T577_DIR=$SCR T577_TAG=$TAG T577_PAR=1 T1593_POP_OUT=$OUT/pop.json T1684_POP_OUT=$OUT/pop.json
export NODE_OPTIONS="--max-old-space-size=6144 --require $ROOT/scripts/t745-vclock.js --require $ROOT/scripts/$PROBE.js"
node scripts/t577-server-run.js $DAYS $SEED > $SCR/run.out 2>&1; RC=$?
tail -c 3000 $SCR/run.out > $OUT/run.tail.txt
rm -f $SCR/*.db $SCR/*.db-wal $SCR/*.db-shm
exit $RC
