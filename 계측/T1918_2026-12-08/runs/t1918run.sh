#!/bin/bash
# t1918run.sh <tag> <arm-env...>   (seed 42 · 800날 · 장부 + T1894 마을 줄)
cd /home/user/Mini
tag=$1; shift; D=/tmp/t1918; mkdir -p $D; rm -f $D/$tag.jsonl $D/$tag-v.jsonl
s=$(date +%s)
env T1918_LED=$D/$tag.jsonl T1894_OBS=$D/$tag-v.jsonl "$@" node -r ./계측/T1918_2026-12-08/t1918-ledger.cjs -r ./계측/T1894_2026-12-08/t1894-obs.cjs scripts/t17-metrics.js 800 42 > $D/$tag.log 2>&1
echo "EXIT $? $(( $(date +%s)-s ))s" >> $D/$tag.log
