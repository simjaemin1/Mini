#!/bin/bash
# T1586 서버 판 하나 — 인자: 지도(old|new) 시드 문(on|off) 꼬리표(base|vNN) [흔들림 마을] · env DAYS(기본 400)
MAP=$1; SEED=$2; DOOR=$3; TAG=$4; EV=$5; DAYS=${DAYS:-400}
WT=/root/t1586w/$MAP; S=$WT/scripts; R=/root/t1586runs
D=$R/srv/$MAP-$SEED-$DOOR-$TAG; mkdir -p $D/tmp; find $D -maxdepth 1 -type f -delete
cd $WT
unset T1532_EPS T1532_EPS_VIL T1297_BIRTH_FOOD T1306_BIRTH_GRADE T1449_NUDGE
export VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T577_DIR=$D T577_TAG=run T577_PAR=1 T745_VCLOCK=1 T699_ROUTE_CACHE=$R/rc-$MAP-L${LANE:-1} TMPDIR=$D/tmp
export T1449_CURVE_OUT=$D/curve.json
if [ "$DOOR" = on ]; then export T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1; fi
if [ -n "$EV" ]; then export T1532_EPS=1 T1532_EPS_VIL=$EV; fi
export NODE_OPTIONS="--max-old-space-size=3072 --require $S/t745-vclock.js --require $S/t1449-vil-curve.cjs"
T0=$(date +%s)
node scripts/t577-server-run.js $DAYS $SEED > $D/run.log 2>&1
rc=$?
[ -f $D/curve.json ] && gzip -f $D/curve.json
find $D -maxdepth 1 -name "*.db*" -type f -delete; [ -f $D/run-$SEED.log ] && gzip -f $D/run-$SEED.log
echo "$(date -u +%FT%TZ) $MAP-$SEED-$DOOR-$TAG rc=$rc $(( $(date +%s)-T0 ))s days=$DAYS ev=$EV lane=${LANE:-1}" >> $R/done.txt
find $D/tmp -type f -delete 2>/dev/null
exit $rc
