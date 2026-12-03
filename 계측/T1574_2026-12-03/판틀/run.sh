#!/bin/bash
# T1574 판틀 — 사용: bash run.sh <old|new> [날수=400] [시드=1020]   (T1532 srv.sh 를 줄인 것)
MAP=$1; DAYS=${2:-400}; SEED=${3:-1020}; WT=/root/t1574w/$MAP; S=$WT/scripts; D=/root/t1574runs/$MAP-$SEED; mkdir -p $D/tmp; cd $WT
export VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T577_DIR=$D T577_TAG=run T577_PAR=1 T745_VCLOCK=1 T699_ROUTE_CACHE=/root/t1574runs/route-cache-$MAP TMPDIR=$D/tmp
export T1449_CURVE_OUT=$D/curve.json T1574_OUT=$D/t1574.json
export NODE_OPTIONS="--max-old-space-size=3072 --require $S/t745-vclock.js --require /root/minirepo/scripts/t1449-vil-curve.cjs --require /root/minirepo/scripts/t1574-observe.cjs"
T0=$(date +%s); node scripts/t577-server-run.js $DAYS $SEED > $D/run.log 2>&1; rc=$?
gzip -f $D/curve.json $D/t1574.json 2>/dev/null; find $D -maxdepth 1 -name "*.db*" -type f -delete
echo "$(date -u +%FT%TZ) $MAP rc=$rc $(( $(date +%s)-T0 ))s" >> /root/t1574runs/done.txt
