#!/bin/bash
# t1928run.sh <tag> <seed> <arm-env...>   (800날 · T1918 장부 + T1894 마을 줄)
cd /home/user/Mini
tag=$1; sd=$2; shift 2; D=/tmp/t1929; mkdir -p $D; rm -f $D/$tag.jsonl $D/$tag-v.jsonl
s=$(date +%s)
env T1918_LED=$D/$tag.jsonl T1918_D0=150 T1918_D1=320 T1894_OBS=$D/$tag-v.jsonl "$@" node -r ./계측/T1918_2026-12-08/t1918-ledger.cjs -r ./계측/T1894_2026-12-08/t1894-obs.cjs scripts/t17-metrics.js 800 $sd > $D/$tag.log 2>&1
echo "EXIT $? $(( $(date +%s)-s ))s" >> $D/$tag.log
