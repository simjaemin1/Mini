#!/bin/bash
# T1532 서버 판 하나 — 인자: 지도(new|old) 시드 날 EPS(빈 값 = 흔들림 없음) [꼬리표] [계측기 끔=noprobe]
MAP=$1; SEED=$2; DAYS=$3; EPS=$4; TAG=${5:-e$4}; PROBE=${6:-noprobe}
WT=/root/t1532w/${SRV_TREE:-$MAP}; S=$WT/scripts
D=/root/t1532runs/srv/$MAP-$SEED-$TAG; mkdir -p $D/tmp; find $D -maxdepth 1 -type f -delete
cd $WT
export VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T577_DIR=$D T577_TAG=run T577_PAR=1 T745_VCLOCK=1 T699_ROUTE_CACHE=/root/t1532runs/route-cache-$MAP TMPDIR=$D/tmp
export T1449_CURVE_OUT=$D/curve.json
unset T1495_EPS T1495_PROBE_OUT T1532_EPS
NO="--max-old-space-size=3072 --require $S/t745-vclock.js"
[ -n "$EPS" ] && export T1532_EPS=$EPS
if [ "$PROBE" = probe ]; then export T1495_PROBE_OUT=$D/probe.jsonl; NO="$NO --require $S/t1495-why-probe.js"; fi
export NODE_OPTIONS="$NO --require /root/t1532runs/obs/t1449-vil-curve.cjs"
T0=$(date +%s)
node scripts/t577-server-run.js $DAYS $SEED > $D/run.log 2>&1
rc=$?
[ -f $D/probe.jsonl ] && gzip -f $D/probe.jsonl
[ -f $D/curve.json ] && gzip -f $D/curve.json
find $D -maxdepth 1 -name "*.db*" -type f -delete; [ -f $D/run-$SEED.log ] && gzip -f $D/run-$SEED.log
echo "$(date -u +%FT%TZ) srv-$MAP-$SEED-$TAG rc=$rc $(( $(date +%s)-T0 ))s days=$DAYS eps=$EPS probe=$PROBE" >> /root/t1532runs/done.txt
find $D/tmp -type f -delete 2>/dev/null
exit $rc
