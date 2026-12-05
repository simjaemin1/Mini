#!/bin/bash
# 한 판: job.sh <OFF|ON> <seed> <days> [outdir-tag]  — 가상 시계 + t1593 프로브(프리로드 둘) · 큰 로그 · DB 는 스크래치패드
ARM=$1; SEED=$2; DAYS=$3; TAG=${4:-${ARM}_${SEED}}
ROOT=/home/user/Mini; D=$ROOT/계측/T1593_2026-12-04/도구
SCR=/tmp/claude-0/s/439122188908/scratchpad/t1593/$TAG; OUT=$D/runs/$TAG
mkdir -p "$SCR" "$OUT"; cd $ROOT
unset T1440_ROAD_RULE T1466_ROAD_FAST T1492_ROAD_SLICE T1423_NO_BUILD
if [ "$ARM" = ON ]; then export T1440_ROAD_RULE=1 T1466_ROAD_FAST=1 T1492_ROAD_SLICE=1 T1423_NO_BUILD=1; fi
export VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=${T400_BUILD_ACT:-1} T745_VCLOCK=1 T699_ROUTE_CACHE=/tmp/durango-route-cache
export T577_DIR=$SCR T577_TAG=$TAG T577_PAR=1 T1593_POP_OUT=$OUT/pop.json
export NODE_OPTIONS="--max-old-space-size=6144 --require $ROOT/scripts/t745-vclock.js --require $ROOT/scripts/t1593-pop-probe.js"
node scripts/t577-server-run.js $DAYS $SEED > $SCR/run.out 2>&1; RC=$?
tail -c 3000 $SCR/run.out > $OUT/run.tail.txt
rm -f $SCR/*.db $SCR/*.db-wal $SCR/*.db-shm
exit $RC
