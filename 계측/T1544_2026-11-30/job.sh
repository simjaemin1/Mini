#!/usr/bin/env bash
# job.sh <root> <id> <날> <끊는 날|-> <덤프 날들> [env …]
set -u
R=$1; id=$2; days=$3; cut=$4; dump=$5; shift 5
O=/root/wt/r1544/runs; OBS=/root/wt/t1544/계측/T1540_2026-11-30/t1540-observe.js; D=$O/$id
[ -f $O/done-$id ] && exit 0
mkdir -p $D/tmp $D/obs; cd $R
DF=0; [ "$cut" != "-" ] && DF=1
CUT="--every $days"; [ "$cut" != "-" ] && CUT="--cuts $cut"
MODE="$days 1020 $CUT --dir $D --tag $id"; [ -f $D/progress.json ] && MODE="--resume $D"
env "$@" LONG_RUN_HEAP_MB=4096 T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 TMPDIR=$D/tmp T1540_OBS=$D/obs T1540_TAG=$id T1540_DUMP=$dump T1540_DUMP_FIRST=$DF TDZ_OUT=$D/tdz.json NODE_OPTIONS="-r $OBS -r /root/wt/r1544/tdzhook.js" node scripts/t1308-long-run.js $MODE >> $D/runner.out 2>&1 < /dev/null
rc=$?; if grep -q '"done": true' $D/progress.json 2>/dev/null; then echo "$(date -u +%FT%TZ) rc=$rc" > $O/done-$id; else echo "$(date -u +%FT%TZ) $id 안 끝남 rc=$rc" >> $O/fail.log; fi
