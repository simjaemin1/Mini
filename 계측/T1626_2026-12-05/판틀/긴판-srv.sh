#!/bin/bash
# T1626 긴 판 서버 하나 — 사용: bash 긴판-srv.sh <0|2> <시드> [날수=730] [WT=작업트리]  (가상 시계 · timeout 없음)
ARM=$1; SEED=$2; DAYS=${3:-730}; WT=${4:-/home/user/Mini}; S=$WT/scripts; R=/tmp/t1626long
D=$R/srv-a$ARM-$SEED; mkdir -p $D/tmp $R/rc; find $D -maxdepth 1 -type f -delete; cd $WT
export VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T577_DIR=$D T577_TAG=run T577_PAR=1 T745_VCLOCK=1 T699_ROUTE_CACHE=$R/rc TMPDIR=$D/tmp
export T1625_OBS_OUT=$R/srv-a$ARM-$SEED${5:+-$5}.json
[ "$ARM" != 0 ] && export T1625_KNOWN_WORLD=$ARM
export NODE_OPTIONS="--max-old-space-size=4096 --require $S/t745-vclock.js --require /home/user/Mini/scripts/t1626-long-observe.cjs"
T0=$(date +%s)
node scripts/t577-server-run.js $DAYS $SEED > $D/run.log 2>&1; rc=$?
find $D -maxdepth 1 -name "*.db*" -type f -delete
echo "$(date -u +%FT%TZ) srv-a$ARM-$SEED${5:+-$5} rc=$rc $(( $(date +%s)-T0 ))s" >> $R/done.txt
