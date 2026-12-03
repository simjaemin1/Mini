#!/bin/bash
# usage: lab.sh <tree-name main|br> <arm> <R tree dir> <root>   (seed 1020 x 200 days)
tree=$1; arm=$2; R=$3; root=$4; D=$root/lab-$arm-1020; S=$R/scripts
source "$(dirname "$0")/armenv.sh" $arm
mkdir -p $D/tmp; cd $R
export TMPDIR=$D/tmp T699_ROUTE_CACHE=/root/t1566runs/rc-$tree-$arm
t0=$(date +%s)
T1449_LAB_OUT=$D/t1449.json T1407_LAB_OUT=$D/t1407.json T1398_OUT=$D/band.json T1385_LAB_OUT=$D/probe.json T17_JSON=$D/world.json T176_JSON=$D/farm.json LAB_SEEDCACHE=/root/t1566runs/seeds-$tree-$arm.json node --max-old-space-size=2500 -r $S/t1398-observe.js -r $S/t1385-lab-probe.js -r $S/t1449-observe.js -r $S/t1407-observe.js scripts/t176-ab.js 200 1020 > $D/run.log 2>&1
rc=$?; t1=$(date +%s)
echo "$(date -u +%FT%TZ) lab-$arm-1020 rc=$rc $((t1-t0))s days=200 tree=$tree $(git -C $R rev-parse --short HEAD)" >> $root/done.txt
