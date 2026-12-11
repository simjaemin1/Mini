#!/bin/bash
# T1625 할 일 7 서버 판 하나 — 사용: bash srv.sh <off|on> [날수=200]  (T1586 srv.sh 를 줄인 것 · 가상 시계 · timeout 없음)
DOOR=$1; DAYS=${2:-200}; SEED=1020; WT=/home/user/Mini; S=$WT/scripts; R=/tmp/t1625pan
D=$R/srv-$DOOR; mkdir -p $D/tmp; find $D -maxdepth 1 -type f -delete; cd $WT
export VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T577_DIR=$D T577_TAG=run T577_PAR=1 T745_VCLOCK=1 T699_ROUTE_CACHE=$R/rc TMPDIR=$D/tmp
export T1625_OBS_OUT=$R/srv-$DOOR.json
[ "$DOOR" = on ] && export T1625_KNOWN_WORLD=1
export NODE_OPTIONS="--max-old-space-size=3072 --require $S/t745-vclock.js --require $S/t1625-pan-observe.cjs"
T0=$(date +%s)
node scripts/t577-server-run.js $DAYS $SEED > $D/run.log 2>&1; rc=$?
find $D -maxdepth 1 -name "*.db*" -type f -delete
echo "$(date -u +%FT%TZ) srv-$DOOR rc=$rc $(( $(date +%s)-T0 ))s" >> $R/done.txt
