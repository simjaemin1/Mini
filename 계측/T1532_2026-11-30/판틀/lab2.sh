#!/bin/bash
# T1532 랩 판 하나 — 인자: 나무(cnew|cold|bnew) 지도(new|old) 팔 시드 날 [뿌리 이름]
TREE=$1; MAP=$2; ARM=$3; SEED=$4; DAYS=$5; ROOTN=${6:-lab-$TREE}
R=/root/t1532w/$TREE; D=/root/t1532runs/$ROOTN/lab-$ARM-$SEED; mkdir -p $D/tmp; find $D -maxdepth 1 -type f -delete
cd $R; unset NODE_OPTIONS
source /root/t1532runs/armenv.sh
export TMPDIR=$D/tmp T699_ROUTE_CACHE=/root/t1532runs/route-cache-lab-$MAP
mkdir -p /root/t1532runs/seeds
S=$R/scripts; OBS="-r /root/t1532runs/diag/arm-split.js -r $S/t1398-observe.js -r $S/t1385-lab-probe.js -r $S/t1449-observe.js -r /root/t1532runs/diag/sw-probe.js"
T0=$(date +%s); HASH=$(git -C $R rev-parse --short HEAD)
SWP_OUT=$D/sw.json T1449_LAB_OUT=$D/t1449.json T1407_LAB_OUT=$D/t1407.json T1398_OUT=$D/band.json T1385_LAB_OUT=$D/probe.json T17_JSON=$D/world.json T176_JSON=$D/farm.json LAB_SEEDCACHE=/root/t1532runs/seeds/lab-seeds-$TREE-$SEED.json \
  node --max-old-space-size=2500 $OBS -r $S/t1407-observe.js scripts/t176-ab.js $DAYS $SEED > $D/run.log 2>&1
rc=$?
echo "$(date -u +%FT%TZ) $ROOTN/lab-$ARM-$SEED rc=$rc $(( $(date +%s)-T0 ))s days=$DAYS tree=$TREE $HASH" >> /root/t1532runs/done.txt
find $D/tmp -type f -delete 2>/dev/null
exit $rc
