#!/bin/bash
# l800.sh <seed> — 새 main 위 랩 800날 켬(t1894-obs 관찰기)
cd /tmp/w1935; sd=$1; D=/tmp/t1935/n/l800; mkdir -p $D; s=$(date +%s)
env T1929_FAMINE_MF=1 T1894_OBS=$D/$sd-on.jsonl node -r ./계측/T1894_2026-12-08/t1894-obs.cjs scripts/t17-metrics.js 800 $sd > $D/$sd-on.log 2>&1
echo "EXIT $? $(( $(date +%s)-s ))s" >> $D/$sd-on.log
